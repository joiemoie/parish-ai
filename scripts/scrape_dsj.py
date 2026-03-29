"""
Scrape all parishes from the Diocese of San Jose directory.
Outputs: data/parishes.json

Usage:
  cd parish-ai
  scripts/.venv/bin/python scripts/scrape_dsj.py
"""

import asyncio
import json
import re
from pathlib import Path
from playwright.async_api import async_playwright
from bs4 import BeautifulSoup

DSJ_URL = "https://www.dsj.org/find-parish/"
OUTPUT = Path(__file__).parent.parent / "data" / "parishes.json"


async def scrape():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()

        print(f"Loading {DSJ_URL} ...")
        await page.goto(DSJ_URL, wait_until="load", timeout=60000)

        # Wait for the parish items to populate
        try:
            await page.wait_for_selector(".inner_data .item", timeout=20000)
        except Exception:
            print("Timed out waiting for .inner_data .item — trying anyway...")

        html = await page.content()
        await browser.close()

    soup = BeautifulSoup(html, "html.parser")
    parishes = []

    # Data is in div.inner_data > div.item > ul > li
    inner_data = soup.find(class_="inner_data")
    if not inner_data:
        print("ERROR: Could not find .inner_data. Page structure may have changed.")
        return []

    items = inner_data.find_all("div", class_="item")
    print(f"Found {len(items)} parishes")

    for item in items:
        link = item.find("a")
        website = link["href"].strip() if link and link.get("href") else None
        name = link.get_text(strip=True) if link else item.find(class_="title").get_text(strip=True)

        def get_field(cls):
            el = item.find(class_=cls)
            return el.get_text(strip=True) if el else None

        parish = {
            "name": name,
            "website": website,
            "address": get_field("address"),
            "city": get_field("city"),
            "zip": get_field("zip"),
            "phone": get_field("phone"),
        }
        parishes.append(parish)
        print(f"  ✓ {name}")

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT, "w") as f:
        json.dump(parishes, f, indent=2)

    print(f"\nSaved {len(parishes)} parishes → {OUTPUT}")
    return parishes


if __name__ == "__main__":
    asyncio.run(scrape())
