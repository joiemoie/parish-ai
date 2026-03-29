"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import ParishCard from "./ParishCard";
import ParishDetailModal from "./ParishDetailModal";
import type { Parish } from "@/lib/parishes";

const ParishMap = dynamic(() => import("./ParishMap"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-navy-card">
      <span className="font-display text-gold/40 text-xs tracking-[0.3em] uppercase animate-pulse">
        Loading Map…
      </span>
    </div>
  ),
});

// ── time helpers ──────────────────────────────────────────────────────────────

function parseTimeMins(timeStr: string): number {
  const m = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!m) return -1;
  let h = parseInt(m[1]);
  const min = parseInt(m[2]);
  const period = m[3].toUpperCase();
  if (period === "PM" && h !== 12) h += 12;
  if (period === "AM" && h === 12) h = 0;
  return h * 60 + min;
}

function formatTimeLabel(mins: number): string {
  if (mins <= 0) return "12 AM";
  if (mins >= 1440) return "Midnight";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return m === 0
    ? `${h12} ${period}`
    : `${h12}:${m.toString().padStart(2, "0")} ${period}`;
}

// ── day category helpers ──────────────────────────────────────────────────────

type DayFilter =
  | "all"
  | "sunday"
  | "saturday"
  | "weekday"
  | "holy_week"
  | "lent"
  | "holy_days"
  | "first_friday"
  | "first_saturday"
  | "confession";

const DAY_FILTERS: { id: DayFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "sunday", label: "Sunday" },
  { id: "saturday", label: "Saturday" },
  { id: "weekday", label: "Weekdays" },
  { id: "holy_week", label: "Holy Week" },
  { id: "lent", label: "Lent" },
  { id: "holy_days", label: "Holy Days" },
  { id: "first_friday", label: "1st Friday" },
  { id: "first_saturday", label: "1st Saturday" },
  { id: "confession", label: "Confession" },
];

const HOLY_WEEK_KW = [
  "palm sunday",
  "holy thursday",
  "good friday",
  "holy saturday",
  "easter vigil",
  "easter sunday",
  "easter monday",
  "triduum",
];

function matchesDay(parish: Parish, filter: DayFilter): boolean {
  if (filter === "all") return true;
  if (filter === "confession") return parish.confession_times.length > 0;

  return parish.mass_times.some((mt) => {
    const d = mt.day.toLowerCase();
    switch (filter) {
      case "sunday":
        return (
          d.includes("sunday") &&
          !HOLY_WEEK_KW.some((kw) => d.includes(kw)) &&
          !d.includes("lent")
        );
      case "saturday":
        return (
          d.includes("saturday") &&
          !d.includes("holy") &&
          !d.includes("first") &&
          !d.includes("1st")
        );
      case "weekday":
        return (
          (d === "daily" ||
            d.includes("monday") ||
            d.includes("tuesday") ||
            d.includes("wednesday") ||
            d.includes("thursday") ||
            (d.includes("friday") &&
              !d.includes("good") &&
              !d.includes("first") &&
              !d.includes("1st"))) &&
          !d.includes("lent")
        );
      case "holy_week":
        return HOLY_WEEK_KW.some((kw) => d.includes(kw));
      case "lent":
        return d.includes("lent") || d === "ash wednesday";
      case "holy_days":
        return d.includes("holy day") || d.includes("holy days");
      case "first_friday":
        return d.includes("first friday") || d.includes("1st friday");
      case "first_saturday":
        return d.includes("first saturday") || d.includes("1st saturday");
      default:
        return false;
    }
  });
}

// ── dual range slider ─────────────────────────────────────────────────────────

function TimeRangeSlider({
  value,
  onChange,
}: {
  value: [number, number];
  onChange: (v: [number, number]) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const MAX = 1440;

  useEffect(() => {
    if (!trackRef.current) return;
    const lo = (value[0] / MAX) * 100;
    const hi = (value[1] / MAX) * 100;
    trackRef.current.style.background = `linear-gradient(to right,
      rgba(201,168,76,0.12) 0%,
      rgba(201,168,76,0.12) ${lo}%,
      rgba(201,168,76,0.65) ${lo}%,
      rgba(201,168,76,0.65) ${hi}%,
      rgba(201,168,76,0.12) ${hi}%,
      rgba(201,168,76,0.12) 100%)`;
  }, [value]);

  return (
    <div className="w-full">
      <div className="flex justify-between mb-2">
        <span className="font-display text-[11px] text-gold tracking-wider">
          {formatTimeLabel(value[0])}
        </span>
        <span className="font-display text-[10px] text-cream-dim tracking-widest uppercase">
          Mass Time Range
        </span>
        <span className="font-display text-[11px] text-gold tracking-wider">
          {formatTimeLabel(value[1])}
        </span>
      </div>
      <div className="relative h-5 flex items-center">
        <div
          ref={trackRef}
          className="absolute inset-x-0 h-[3px] rounded-full pointer-events-none"
        />
        <input
          type="range"
          min={0}
          max={MAX}
          step={15}
          value={value[0]}
          onChange={(e) => {
            const v = Math.min(Number(e.target.value), value[1] - 15);
            onChange([v, value[1]]);
          }}
          className="time-range-input absolute inset-0 w-full"
        />
        <input
          type="range"
          min={0}
          max={MAX}
          step={15}
          value={value[1]}
          onChange={(e) => {
            const v = Math.max(Number(e.target.value), value[0] + 15);
            onChange([value[0], v]);
          }}
          className="time-range-input absolute inset-0 w-full"
        />
      </div>
    </div>
  );
}

// ── main component ────────────────────────────────────────────────────────────

export default function SearchableParishGrid({
  parishes,
}: {
  parishes: Parish[];
}) {
  const [query, setQuery] = useState("");
  const [timeRange, setTimeRange] = useState<[number, number]>([0, 1440]);
  const [dayFilter, setDayFilter] = useState<DayFilter>("all");
  const [view, setView] = useState<"grid" | "map">("map");
  const [selected, setSelected] = useState<Parish | null>(null);
  const [detailParish, setDetailParish] = useState<Parish | null>(null);
  const selectedCardRef = useRef<HTMLDivElement>(null);

  const timeFiltering = timeRange[0] > 0 || timeRange[1] < 1440;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return parishes.filter((p) => {
      if (
        q &&
        !(
          p.name.toLowerCase().includes(q) ||
          p.city?.toLowerCase().includes(q) ||
          p.address?.toLowerCase().includes(q) ||
          p.zip?.includes(q) ||
          p.languages.some((l) => l.toLowerCase().includes(q))
        )
      )
        return false;

      if (timeFiltering) {
        if (p.mass_times.length === 0) return false;
        const [lo, hi] = timeRange;
        const hasMatch = p.mass_times.some((mt) => {
          const m = parseTimeMins(mt.time);
          return m >= lo && m <= hi;
        });
        if (!hasMatch) return false;
      }

      if (!matchesDay(p, dayFilter)) return false;

      return true;
    });
  }, [query, timeRange, dayFilter, parishes, timeFiltering]);

  // scroll selected card into view in map mode
  useEffect(() => {
    if (selected && view === "map") {
      selectedCardRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [selected, view]);

  function openDetail(parish: Parish) {
    setDetailParish(parish);
  }

  return (
    <>
      {/* ── Controls ── */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center mb-5">
        <div className="relative flex-1 min-w-0">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, city, language…"
            className="w-full bg-navy-card/60 border border-gold/30 focus:border-gold/70 outline-none px-5 py-3 font-body text-cream placeholder:text-cream-dim text-base transition-colors duration-200 tracking-wide"
            aria-label="Search parishes"
          />
          <span
            aria-hidden="true"
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gold/25 text-sm pointer-events-none select-none"
          >
            ✦
          </span>
        </div>
        <div className="flex border border-gold/25 shrink-0">
          {(["map", "grid"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`font-display text-[11px] tracking-[0.25em] uppercase px-5 py-3 transition-colors duration-150 ${
                view === v
                  ? "bg-gold/15 text-gold"
                  : "text-cream-dim hover:text-cream"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* ── Time range filter ── */}
      <div className="mb-4 bg-navy-card/40 border border-gold/15 px-6 py-4">
        <TimeRangeSlider value={timeRange} onChange={setTimeRange} />
        {timeFiltering && (
          <button
            onClick={() => setTimeRange([0, 1440])}
            className="mt-3 font-display text-[10px] tracking-[0.25em] uppercase text-cream-dim hover:text-gold transition-colors duration-150"
          >
            ✕ Clear time filter
          </button>
        )}
      </div>

      {/* ── Day filter pills ── */}
      <div className="flex flex-wrap gap-2 mb-6">
        {DAY_FILTERS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setDayFilter(id)}
            className={`font-display text-[10px] tracking-[0.2em] uppercase px-3 py-1.5 border transition-colors duration-150 ${
              dayFilter === id
                ? id === "holy_week"
                  ? "border-crimson/60 bg-crimson/15 text-crimson-light"
                  : id === "confession"
                  ? "border-gold-dim/60 bg-gold-dim/15 text-gold"
                  : "border-gold/55 bg-gold/12 text-gold"
                : "border-gold/15 text-cream-dim hover:border-gold/30 hover:text-cream"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Result count ── */}
      <p className="font-display text-center text-cream-dim text-xs tracking-[0.3em] uppercase mb-6">
        {filtered.length === 0
          ? "No parishes found"
          : `${filtered.length} ${
              filtered.length === 1 ? "Parish" : "Parishes"
            }${query ? ` · "${query}"` : ""}${
              timeFiltering
                ? ` · ${formatTimeLabel(timeRange[0])}–${formatTimeLabel(timeRange[1])}`
                : ""
            }${dayFilter !== "all" ? ` · ${DAY_FILTERS.find((f) => f.id === dayFilter)?.label}` : ""}`}
      </p>

      {/* ── Grid view ── */}
      {view === "grid" && (
        <>
          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((parish) => (
                <div
                  key={parish.name}
                  onClick={() => openDetail(parish)}
                  className="cursor-pointer"
                >
                  <ParishCard parish={parish} />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-24">
              <div className="font-display text-gold/20 text-4xl mb-4">✦</div>
              <p className="font-body text-cream-muted text-lg italic">
                No parishes match your filters.
              </p>
            </div>
          )}
        </>
      )}

      {/* ── Map view ── */}
      {view === "map" && (
        <div
          className="flex border border-gold/15 overflow-hidden"
          style={{ height: "78vh" }}
        >
          {/* Left: scrollable list */}
          <div
            className="w-80 shrink-0 overflow-y-auto border-r border-gold/10 bg-navy/60"
            style={{ scrollbarWidth: "thin" }}
          >
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-6">
                <div className="font-display text-gold/20 text-3xl mb-3">✦</div>
                <p className="font-body text-cream-muted text-sm italic">
                  No parishes match.
                </p>
              </div>
            ) : (
              filtered.map((parish) => (
                <div
                  key={parish.name}
                  ref={selected?.name === parish.name ? selectedCardRef : null}
                  onClick={() => {
                    setSelected(parish);
                    openDetail(parish);
                  }}
                  className={`cursor-pointer border-b border-gold/8 transition-colors duration-150 ${
                    selected?.name === parish.name
                      ? "bg-gold/8"
                      : "hover:bg-navy-light/40"
                  }`}
                >
                  <ParishCardCompact
                    parish={parish}
                    isSelected={selected?.name === parish.name}
                  />
                </div>
              ))
            )}
          </div>

          {/* Right: map */}
          <div className="flex-1 relative">
            <ParishMap
              parishes={filtered}
              selected={selected}
              onSelect={(p) => {
                setSelected(p);
                openDetail(p);
              }}
            />
          </div>
        </div>
      )}

      {/* ── Detail modal ── */}
      {detailParish && (
        <ParishDetailModal
          parish={detailParish}
          onClose={() => setDetailParish(null)}
        />
      )}
    </>
  );
}

// ── compact sidebar card ──────────────────────────────────────────────────────

function ParishCardCompact({
  parish,
  isSelected,
}: {
  parish: Parish;
  isSelected: boolean;
}) {
  return (
    <div className="px-4 py-3">
      <div
        className={`font-display text-[12px] font-semibold leading-snug tracking-wide mb-0.5 transition-colors duration-150 ${
          isSelected ? "text-gold-light" : "text-gold"
        }`}
      >
        {parish.name}
      </div>
      <div className="font-body text-cream-dim text-xs mb-1.5">{parish.city}</div>
      {parish.mass_times.slice(0, 2).map((mt, i) => (
        <div key={i} className="font-body text-cream-muted text-xs leading-relaxed">
          <span className="text-gold/35 mr-1 text-[9px]">✦</span>
          {mt.day} · {mt.time}
          {mt.language && mt.language !== "English" && (
            <span className="text-crimson-light ml-1">({mt.language})</span>
          )}
        </div>
      ))}
      {parish.mass_times.length > 2 && (
        <div className="font-display text-[9px] tracking-widest text-cream-dim uppercase mt-0.5">
          +{parish.mass_times.length - 2} more
        </div>
      )}
      {parish.mass_times.length === 0 && (
        <div className="font-body text-cream-dim text-xs italic">
          Schedule unavailable
        </div>
      )}
      {parish.confession_times.length > 0 && (
        <div className="font-display text-[9px] tracking-widest text-gold-dim uppercase mt-1.5">
          Confession available
        </div>
      )}
    </div>
  );
}
