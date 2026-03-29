"""
Enrich each parish with mass times, languages, and livestream links.
Uses httpx to scrape parish websites + Claude Haiku to extract structured data.

Usage:
  cd parish-ai
  ANTHROPIC_API_KEY=sk-... scripts/.venv/bin/python scripts/enrich_parishes.py
"""

import asyncio
import json
import os
import re
from pathlib import Path
from urllib.parse import urlparse, urljoin

import httpx
from anthropic import Anthropic
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from playwright.async_api import async_playwright
from playwright_stealth import Stealth

load_dotenv(Path(__file__).parent.parent / ".env")

INPUT = Path(__file__).parent.parent / "data" / "parishes.json"
OUTPUT = Path(__file__).parent.parent / "data" / "parishes_enriched.json"

client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
}
TIMEOUT = 15

# Typo/broken URLs in the DSJ directory → correct URLs
URL_CORRECTIONS = {
    "https://www.stnicholasandwilliam.org/": "https://stnicholasandstwilliam.org/",
    "http://www.stnicholasandwilliam.org/": "https://stnicholasandstwilliam.org/",
}


def find_livestream_urls(text: str) -> list[str]:
    """Extract YouTube/Facebook/Vimeo livestream links from raw text."""
    patterns = [
        r"https?://(?:www\.)?youtube\.com/(?:watch\?v=|live/|channel/|c/|@)[\w\-?=&@]+",
        r"https?://youtu\.be/[\w\-]+",
        r"https?://(?:www\.)?facebook\.com/[\w./]+(?:live|video)[\w./\-?=&]*",
        r"https?://(?:www\.)?vimeo\.com/[\w/]+",
    ]
    urls = []
    for p in patterns:
        urls.extend(re.findall(p, text, re.IGNORECASE))
    return list(set(urls))


def is_cloudflare_blocked(response) -> bool:
    """Detect Cloudflare managed challenge / bot block."""
    if response.status_code in (403, 503) and response.headers.get("cf-mitigated") == "challenge":
        return True
    if "Enable JavaScript and cookies to continue" in response.text:
        return True
    return False


def is_parked_domain(html: str) -> bool:
    """Detect domain parking / squatter pages."""
    indicators = ["parklogic.com", "sedoparking.com", "domain is for sale",
                  "buy this domain", "this domain is parked"]
    lower = html.lower()
    return any(ind in lower for ind in indicators)


async def _playwright_fetch(url: str) -> tuple[str, str] | None:
    """Fetch a page with a stealth browser, returning (html, visible_text) or None."""
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        try:
            context = await browser.new_context(
                user_agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
            )
            page = await context.new_page()
            await Stealth().apply_stealth_async(page)
            await page.goto(url, wait_until="domcontentloaded", timeout=30000)
            await page.wait_for_timeout(3000)  # let JS settle / Cloudflare redirect
            html = await page.content()
            soup = BeautifulSoup(html, "html.parser")
            for tag in soup(["script", "style", "nav", "footer", "header"]):
                tag.decompose()
            text = soup.get_text(separator="\n", strip=True)
            return html, text
        except Exception as e:
            print(f"    ✗ Playwright failed for {url}: {e}")
            return None
        finally:
            await browser.close()


def fetch_with_playwright(url: str) -> tuple[str, str] | None:
    """Sync wrapper around the async Playwright fetch."""
    return asyncio.run(_playwright_fetch(url))


def fetch_page(url: str) -> str | None:
    """Fetch a page and return visible text, or None on failure."""
    try:
        r = httpx.get(url, headers=HEADERS, timeout=TIMEOUT, follow_redirects=True)
        r.raise_for_status()
        soup = BeautifulSoup(r.text, "html.parser")
        # Remove scripts and styles
        for tag in soup(["script", "style", "nav", "footer", "header"]):
            tag.decompose()
        return soup.get_text(separator="\n", strip=True)
    except Exception as e:
        return None


def find_mass_times_page(base_url: str, homepage_html: str) -> str | None:
    """Try to find a dedicated mass times / worship / schedule page."""
    soup = BeautifulSoup(homepage_html, "html.parser")
    keywords = ["mass", "schedule", "worship", "times", "liturgy", "sacrament"]
    for a in soup.find_all("a", href=True):
        href = a["href"].lower()
        text = a.get_text().lower()
        if any(kw in href or kw in text for kw in keywords):
            full_url = href if href.startswith("http") else base_url.rstrip("/") + "/" + href.lstrip("/")
            return full_url
    return None


def extract_links(base_url: str, html: str) -> list[dict]:
    """Extract all internal links from a page as {text, href} dicts."""
    base_domain = urlparse(base_url).netloc
    soup = BeautifulSoup(html, "html.parser")
    links = []
    seen = set()
    for a in soup.find_all("a", href=True):
        href = a["href"].strip()
        if not href or href.startswith(("#", "mailto:", "tel:", "javascript:")):
            continue
        full = urljoin(base_url, href)
        # Stay on the same domain
        if urlparse(full).netloc != base_domain:
            continue
        if full in seen:
            continue
        seen.add(full)
        links.append({"text": a.get_text(strip=True), "href": full})
    return links[:80]  # cap to avoid huge prompts


def ai_pick_best_link(parish_name: str, current_url: str, links: list[dict], visited: set) -> str | None:
    """Use Claude Haiku to pick the link most likely to lead to mass times."""
    unvisited = [l for l in links if l["href"] not in visited]
    if not unvisited:
        return None

    link_list = "\n".join(f'  {l["text"]!r} → {l["href"]}' for l in unvisited[:50])
    prompt = f"""You are helping find mass schedule information for a Catholic parish website.
Parish: {parish_name}
Current page: {current_url}

Available links:
{link_list}

Which single link is most likely to lead to mass times, liturgy schedule, or worship information?
Reply with ONLY the exact URL from the list above, or the word "none" if none look promising."""

    response = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=200,
        messages=[{"role": "user", "content": prompt}],
    )
    result = response.content[0].text.strip()
    if result.lower() == "none" or not result.startswith("http"):
        return None
    # Validate it's actually in our list
    valid_hrefs = {l["href"] for l in unvisited}
    return result if result in valid_hrefs else None


def ai_guided_browse(parish_name: str, start_url: str, start_html: str, max_depth: int = 3) -> str:
    """
    Walk up to max_depth link levels using AI to pick the most promising link at each step.
    Returns accumulated page text from all visited pages.
    """
    visited = {start_url}
    current_url = start_url
    current_html = start_html
    accumulated_text = ""

    for depth in range(max_depth):
        links = extract_links(current_url, current_html)
        next_url = ai_pick_best_link(parish_name, current_url, links, visited)
        if not next_url:
            print(f"    AI found no promising links at depth {depth + 1}")
            break

        print(f"    AI browsing → {next_url}")
        visited.add(next_url)

        try:
            r = httpx.get(next_url, headers=HEADERS, timeout=TIMEOUT, follow_redirects=True)
            r.raise_for_status()
            current_html = r.text
            soup = BeautifulSoup(current_html, "html.parser")
            for tag in soup(["script", "style", "nav", "footer", "header"]):
                tag.decompose()
            page_text = soup.get_text(separator="\n", strip=True)
            accumulated_text += f"\n\n--- PAGE: {next_url} ---\n{page_text}"
            current_url = next_url
        except Exception as e:
            print(f"    ✗ Failed to fetch {next_url}: {e}")
            break

    return accumulated_text


def extract_with_ai(parish_name: str, raw_text: str) -> dict:
    """Use Claude Haiku to extract structured data from raw parish page text."""
    prompt = f"""You are extracting structured data from a Catholic parish website.

Parish: {parish_name}

Website text (may be messy):
---
{raw_text[:6000]}
---

Extract the following and return ONLY valid JSON (no markdown, no explanation):
{{
  "mass_times": [
    {{"day": "Sunday", "time": "9:00 AM", "language": "English", "notes": ""}},
    ...
  ],
  "languages": ["English", "Spanish"],
  "confession_times": ["Saturday 3:00-4:00 PM"],
  "livestream_url": "https://... or null"
}}

Rules:
- mass_times: list all masses found. day can be "Sunday", "Saturday", "Daily", "Monday-Friday", etc.
- languages: list all languages offered across all masses
- confession_times: list as plain strings
- livestream_url: YouTube/Facebook/Vimeo URL if found, else null
- If info is not found, use empty array [] or null
"""

    response = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=1024,
        messages=[{"role": "user", "content": prompt}],
    )
    text = response.content[0].text.strip()
    # Strip markdown code fences if present
    text = re.sub(r"^```(?:json)?\n?", "", text)
    text = re.sub(r"\n?```$", "", text)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return {"mass_times": [], "languages": [], "confession_times": [], "livestream_url": None}


def enrich_parish(parish: dict) -> dict:
    empty = {"mass_times": [], "languages": [], "confession_times": [], "livestream_url": None}

    website = parish.get("website")
    if not website:
        print(f"  ⚠ No website for {parish['name']}, skipping")
        return {**parish, **empty}

    # Apply known URL corrections (typos in DSJ directory)
    website = URL_CORRECTIONS.get(website, website)

    print(f"  Fetching {website}")

    homepage_html = None
    homepage_text = None

    # --- Attempt 1: plain httpx ---
    try:
        r = httpx.get(website, headers=HEADERS, timeout=TIMEOUT, follow_redirects=True)

        if is_parked_domain(r.text):
            print(f"    ✗ Domain is parked/squatted — skipping")
            return {**parish, **empty}

        if is_cloudflare_blocked(r):
            print(f"    ⚠ Cloudflare challenge detected — falling back to Playwright")
        else:
            homepage_html = r.text
            soup = BeautifulSoup(homepage_html, "html.parser")
            for tag in soup(["script", "style", "nav", "footer"]):
                tag.decompose()
            homepage_text = soup.get_text(separator="\n", strip=True)
    except Exception as e:
        print(f"    ✗ httpx failed: {e}")

    # --- Attempt 2: Playwright fallback (Cloudflare or httpx failure) ---
    if homepage_html is None:
        result = fetch_with_playwright(website)
        if result is None:
            print(f"    ✗ Playwright also failed — skipping")
            return {**parish, **empty}
        homepage_html, homepage_text = result
        print(f"    ✓ Playwright fetched homepage")

        # For Cloudflare-protected (eCatholic) sites, also try /mass-times directly
        mass_times_url = website.rstrip("/") + "/mass-times"
        pw_result = fetch_with_playwright(mass_times_url)
        if pw_result:
            _, mt_text = pw_result
            print(f"    + Playwright fetched {mass_times_url}")
            # Prioritise mass-times page text in extraction
            extracted = extract_with_ai(parish["name"], mt_text + "\n\n" + homepage_text)
            scraped_livestream = find_livestream_urls(homepage_html)
            if not extracted.get("livestream_url") and scraped_livestream:
                extracted["livestream_url"] = scraped_livestream[0]
            return {**parish, **extracted}

    # Try to also fetch a mass times sub-page
    extra_text = ""
    mass_page_url = find_mass_times_page(website, homepage_html)
    if mass_page_url and mass_page_url != website:
        extra = fetch_page(mass_page_url)
        if extra:
            print(f"    + Found mass times page: {mass_page_url}")
            extra_text = "\n\n--- MASS TIMES PAGE ---\n" + extra

    full_text = homepage_text + extra_text

    # Check for livestream URLs directly in raw HTML
    scraped_livestream = find_livestream_urls(homepage_html)

    # Extract with AI
    extracted = extract_with_ai(parish["name"], full_text)

    # If no mass times found, let AI browse up to 3 levels deep
    if not extracted.get("mass_times"):
        print(f"    No mass times found — starting AI-guided browse (up to 3 levels)...")
        ai_text = ai_guided_browse(parish["name"], website, homepage_html, max_depth=3)
        if ai_text:
            # Put AI-browsed pages FIRST so they aren't cut off by the 6000-char limit
            extracted = extract_with_ai(parish["name"], ai_text + "\n\n" + full_text)

    # Prefer scraped livestream URL if AI missed it
    if not extracted.get("livestream_url") and scraped_livestream:
        extracted["livestream_url"] = scraped_livestream[0]

    return {**parish, **extracted}


def main():
    parishes = json.loads(INPUT.read_text())
    print(f"Enriching {len(parishes)} parishes...\n")

    enriched = []
    for i, parish in enumerate(parishes, 1):
        print(f"[{i}/{len(parishes)}] {parish['name']}")
        result = enrich_parish(parish)
        enriched.append(result)

        # Save incrementally so we don't lose progress
        OUTPUT.write_text(json.dumps(enriched, indent=2))

    print(f"\nDone! Saved → {OUTPUT}")


if __name__ == "__main__":
    main()
