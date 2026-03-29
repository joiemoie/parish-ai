"use client";

import { useState, useMemo } from "react";
import dynamic from "next/dynamic";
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

const DAY_FILTERS = [
  { id: "all", label: "All" },
  { id: "monday", label: "Mon" },
  { id: "tuesday", label: "Tue" },
  { id: "wednesday", label: "Wed" },
  { id: "thursday", label: "Thu" },
  { id: "friday", label: "Fri" },
  { id: "saturday", label: "Sat" },
  { id: "sunday", label: "Sun" },
  { id: "first_friday", label: "1st Friday" },
  { id: "appointment", label: "By Appt." },
];

function matchesConfessionDay(parish: Parish, filter: string): boolean {
  if (filter === "all") return true;
  return parish.confession_times.some((ct) => {
    const c = ct.toLowerCase();
    switch (filter) {
      case "monday": return c.includes("monday") || c.includes("mon");
      case "tuesday": return c.includes("tuesday") || c.includes("tue");
      case "wednesday": return c.includes("wednesday") || c.includes("wed");
      case "thursday": return c.includes("thursday") || c.includes("thu");
      case "friday": return (c.includes("friday") || c.includes("fri")) && !c.includes("first") && !c.includes("1st");
      case "saturday": return c.includes("saturday") || c.includes("sat");
      case "sunday": return c.includes("sunday") || c.includes("sun") || c.includes("during all sunday");
      case "first_friday": return c.includes("first friday") || c.includes("1st friday");
      case "appointment": return c.includes("appointment") || c.includes("appt");
      default: return true;
    }
  });
}

export default function ConfessionView({ parishes }: { parishes: Parish[] }) {
  const [query, setQuery] = useState("");
  const [dayFilter, setDayFilter] = useState("all");
  const [view, setView] = useState<"grid" | "map">("map");
  const [selected, setSelected] = useState<Parish | null>(null);
  const [detailParish, setDetailParish] = useState<Parish | null>(null);

  const withConfession = useMemo(
    () => parishes.filter((p) => p.confession_times.length > 0),
    [parishes]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return withConfession.filter((p) => {
      if (
        q &&
        !(
          p.name.toLowerCase().includes(q) ||
          p.city?.toLowerCase().includes(q) ||
          p.confession_times.some((ct) => ct.toLowerCase().includes(q))
        )
      )
        return false;
      if (!matchesConfessionDay(p, dayFilter)) return false;
      return true;
    });
  }, [query, dayFilter, withConfession]);

  function openDetail(parish: Parish) {
    setDetailParish(parish);
  }

  return (
    <>
      {/* Controls */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center mb-5">
        <div className="relative flex-1 min-w-0">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by parish name or city…"
            className="w-full bg-navy-card/60 border border-gold/30 focus:border-gold/70 outline-none px-5 py-3 font-body text-cream placeholder:text-cream-dim text-base transition-colors duration-200 tracking-wide"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gold/25 text-sm pointer-events-none">✦</span>
        </div>
        <div className="flex border border-gold/25 shrink-0">
          {(["map", "grid"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`font-display text-[11px] tracking-[0.25em] uppercase px-5 py-3 transition-colors duration-150 ${
                view === v ? "bg-gold/15 text-gold" : "text-cream-dim hover:text-cream"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Day filter pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        {DAY_FILTERS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setDayFilter(id)}
            className={`font-display text-[10px] tracking-[0.2em] uppercase px-3 py-1.5 border transition-colors duration-150 ${
              dayFilter === id
                ? "border-gold/55 bg-gold/12 text-gold"
                : "border-gold/15 text-cream-dim hover:border-gold/30 hover:text-cream"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Result count */}
      <p className="font-display text-center text-cream-dim text-xs tracking-[0.3em] uppercase mb-6">
        {filtered.length === 0
          ? "No parishes found"
          : `${filtered.length} ${filtered.length === 1 ? "Parish" : "Parishes"} with confession${
              dayFilter !== "all" ? ` · ${DAY_FILTERS.find((f) => f.id === dayFilter)?.label}` : ""
            }`}
      </p>

      {/* Grid view */}
      {view === "grid" && (
        <>
          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((parish) => (
                <div
                  key={parish.name}
                  onClick={() => openDetail(parish)}
                  className="cursor-pointer parish-card group relative border border-gold/20 bg-navy-card hover:border-gold/40"
                >
                  <div className="absolute -top-[5px] left-1/2 -translate-x-1/2 w-[9px] h-[9px] bg-navy-card border border-gold/35 rotate-45" />
                  <div className="p-6">
                    <h2 className="font-display text-gold text-base font-semibold leading-snug tracking-wide mb-1 group-hover:text-gold-light transition-colors">
                      {parish.name}
                    </h2>
                    <p className="font-body text-cream-muted text-sm mb-4">
                      {[parish.city, parish.address].filter(Boolean).join(" — ")}
                    </p>
                    <div className="gold-rule mb-4" />
                    <ul className="space-y-1.5">
                      {parish.confession_times.map((ct, i) => (
                        <li key={i} className="flex items-baseline gap-2 text-sm">
                          <span className="text-gold/40 text-[10px] flex-shrink-0">✦</span>
                          <span className="font-body text-cream-muted">{ct}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 pt-3 border-t border-gold/10 flex justify-end">
                      <span className="font-display text-[10px] tracking-[0.2em] uppercase text-gold/40 group-hover:text-gold transition-colors">
                        View Parish →
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-24">
              <div className="font-display text-gold/20 text-4xl mb-4">✦</div>
              <p className="font-body text-cream-muted text-lg italic">No parishes match your filters.</p>
            </div>
          )}
        </>
      )}

      {/* Map view */}
      {view === "map" && (
        <div className="flex border border-gold/15 overflow-hidden" style={{ height: "78vh" }}>
          <div className="w-80 shrink-0 overflow-y-auto border-r border-gold/10 bg-navy/60" style={{ scrollbarWidth: "thin" }}>
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-6">
                <div className="font-display text-gold/20 text-3xl mb-3">✦</div>
                <p className="font-body text-cream-muted text-sm italic">No parishes match.</p>
              </div>
            ) : (
              filtered.map((parish) => (
                <div
                  key={parish.name}
                  onClick={() => { setSelected(parish); openDetail(parish); }}
                  className={`cursor-pointer border-b border-gold/8 transition-colors duration-150 px-4 py-3 ${
                    selected?.name === parish.name ? "bg-gold/8" : "hover:bg-navy-light/40"
                  }`}
                >
                  <div className={`font-display text-[12px] font-semibold leading-snug tracking-wide mb-0.5 ${
                    selected?.name === parish.name ? "text-gold-light" : "text-gold"
                  }`}>
                    {parish.name}
                  </div>
                  <div className="font-body text-cream-dim text-xs mb-1.5">{parish.city}</div>
                  {parish.confession_times.slice(0, 2).map((ct, i) => (
                    <div key={i} className="font-body text-cream-muted text-xs leading-relaxed">
                      <span className="text-gold/35 mr-1 text-[9px]">✦</span>{ct}
                    </div>
                  ))}
                  {parish.confession_times.length > 2 && (
                    <div className="font-display text-[9px] tracking-widest text-cream-dim uppercase mt-0.5">
                      +{parish.confession_times.length - 2} more
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
          <div className="flex-1 relative">
            <ParishMap
              parishes={filtered}
              selected={selected}
              onSelect={(p) => { setSelected(p); openDetail(p); }}
            />
          </div>
        </div>
      )}

      {detailParish && (
        <ParishDetailModal parish={detailParish} onClose={() => setDetailParish(null)} />
      )}
    </>
  );
}
