"use client";

import { useEffect, useCallback } from "react";
import type { Parish, MassTime } from "@/lib/parishes";

// ── day categorisation ────────────────────────────────────────────────────────

type MassGroup = {
  label: string;
  accent: string;
  times: MassTime[];
};

const HOLY_WEEK_DAYS = [
  "palm sunday",
  "holy thursday",
  "good friday",
  "holy saturday",
  "easter vigil",
  "easter sunday",
  "easter monday",
];

function categorizeMassTimes(times: MassTime[]): MassGroup[] {
  const regular: MassTime[] = [];
  const lent: MassTime[] = [];
  const holyWeek: MassTime[] = [];
  const special: MassTime[] = [];

  for (const mt of times) {
    const d = mt.day.toLowerCase();
    if (HOLY_WEEK_DAYS.some((kw) => d.includes(kw))) {
      holyWeek.push(mt);
    } else if (d.includes("lent") || d.includes("ash wednesday")) {
      lent.push(mt);
    } else if (
      d.includes("first") ||
      d.includes("1st") ||
      d.includes("holy day") ||
      d.includes("holiday") ||
      d.includes("divine mercy")
    ) {
      special.push(mt);
    } else {
      regular.push(mt);
    }
  }

  const groups: MassGroup[] = [];
  if (regular.length) groups.push({ label: "Regular Schedule", accent: "#C9A84C", times: regular });
  if (lent.length) groups.push({ label: "Lenten Season", accent: "#7A6230", times: lent });
  if (holyWeek.length) groups.push({ label: "Holy Week & Easter", accent: "#C0392B", times: holyWeek });
  if (special.length) groups.push({ label: "Special Observances", accent: "#8B6914", times: special });
  return groups;
}

// ── component ────────────────────────────────────────────────────────────────

interface Props {
  parish: Parish;
  onClose: () => void;
}

export default function ParishDetailModal({ parish, onClose }: Props) {
  const groups = categorizeMassTimes(parish.mass_times);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [handleKeyDown]);

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      style={{ background: "rgba(4,7,15,0.88)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-gold/30 bg-navy-card"
        style={{ boxShadow: "0 0 60px rgba(201,168,76,0.08), 0 24px 64px rgba(0,0,0,0.7)" }}
      >
        {/* Top ornament bar */}
        <div className="h-px w-full" style={{ background: "linear-gradient(to right, transparent, rgba(201,168,76,0.6), transparent)" }} />

        {/* Header */}
        <div className="px-8 pt-8 pb-6 border-b border-gold/12">
          {/* Cross + close */}
          <div className="flex justify-between items-start mb-4">
            <SmallCross />
            <button
              onClick={onClose}
              className="font-display text-[10px] tracking-[0.3em] uppercase text-cream-dim hover:text-gold transition-colors duration-150 flex items-center gap-2"
            >
              <span>Close</span>
              <span className="text-gold/40">✕</span>
            </button>
          </div>

          <h2 className="font-display text-gold text-2xl md:text-3xl font-bold tracking-wide leading-tight mb-2">
            {parish.name}
          </h2>

          {/* Address / contact row */}
          <div className="flex flex-wrap gap-x-6 gap-y-1 font-body text-cream-muted text-sm mt-3">
            {parish.address && parish.city && (
              <span>
                {parish.address}, {parish.city}
                {parish.zip ? ` ${parish.zip}` : ""}
              </span>
            )}
            {parish.phone && (
              <a href={`tel:${parish.phone}`} className="hover:text-cream transition-colors">
                {parish.phone}
              </a>
            )}
            {parish.website && (
              <a
                href={parish.website}
                target="_blank"
                rel="noopener noreferrer"
                className="font-display text-[11px] tracking-[0.2em] uppercase text-gold/60 hover:text-gold transition-colors"
              >
                Parish Website →
              </a>
            )}
          </div>

          {/* Languages */}
          {parish.languages.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-4">
              {parish.languages.map((lang) => (
                <span
                  key={lang}
                  className="font-display text-[10px] tracking-[0.15em] uppercase px-2.5 py-0.5 border border-crimson/45 text-crimson-light"
                >
                  {lang}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="px-8 py-6 space-y-7">
          {/* Mass times — grouped */}
          {groups.length > 0 ? (
            groups.map((group) => (
              <section key={group.label}>
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="w-1 h-4 rounded-full"
                    style={{ background: group.accent }}
                  />
                  <h3
                    className="font-display text-[11px] tracking-[0.28em] uppercase"
                    style={{ color: group.accent }}
                  >
                    {group.label}
                  </h3>
                  <div className="flex-1 h-px" style={{ background: `${group.accent}22` }} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2">
                  {group.times.map((mt, i) => (
                    <div key={i} className="flex items-baseline gap-2.5">
                      <span className="text-gold/35 text-[9px] flex-shrink-0 mt-0.5">✦</span>
                      <div className="min-w-0">
                        <span className="font-body text-cream text-sm">{mt.day}</span>
                        <span className="text-cream-dim mx-1.5">·</span>
                        <span className="font-body text-cream-muted text-sm">{mt.time}</span>
                        {mt.language && mt.language !== "English" && (
                          <span className="font-body text-crimson-light text-xs ml-2">
                            {mt.language}
                          </span>
                        )}
                        {mt.notes && (
                          <p className="font-body text-cream-dim text-xs italic mt-0.5 leading-snug">
                            {mt.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))
          ) : (
            <p className="font-body text-cream-dim text-sm italic text-center py-6">
              Mass schedule not yet available.
            </p>
          )}

          {/* Confession times */}
          {parish.confession_times.length > 0 && (
            <section>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-1 h-4 rounded-full bg-navy-light" style={{ background: "rgba(201,168,76,0.3)" }} />
                <h3 className="font-display text-[11px] tracking-[0.28em] uppercase text-cream-dim">
                  Confession
                </h3>
                <div className="flex-1 h-px bg-gold/8" />
              </div>
              <div className="space-y-1.5">
                {parish.confession_times.map((ct, i) => (
                  <div key={i} className="flex items-baseline gap-2.5">
                    <span className="text-gold/25 text-[9px]">✦</span>
                    <span className="font-body text-cream-muted text-sm">{ct}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Livestream */}
          {parish.livestream_url && (
            <section>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-1 h-4 rounded-full" style={{ background: "rgba(192,57,43,0.5)" }} />
                <h3 className="font-display text-[11px] tracking-[0.28em] uppercase text-crimson-light/70">
                  Livestream
                </h3>
                <div className="flex-1 h-px" style={{ background: "rgba(192,57,43,0.12)" }} />
              </div>
              <a
                href={parish.livestream_url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-body text-sm text-crimson-light hover:text-cream transition-colors break-all"
              >
                {parish.livestream_url}
              </a>
            </section>
          )}
        </div>

        {/* Bottom ornament */}
        <div className="px-8 py-5 border-t border-gold/10 flex justify-center">
          <div className="flex items-center gap-3 text-gold/20">
            <div className="h-px w-16 bg-gold/15" />
            <span className="text-xs">✦</span>
            <div className="h-px w-16 bg-gold/15" />
          </div>
        </div>
      </div>
    </div>
  );
}

function SmallCross() {
  return (
    <svg width="16" height="22" viewBox="0 0 16 22" fill="none" aria-hidden="true">
      <rect x="6.5" y="0" width="3" height="22" rx="0.5" fill="#C9A84C" opacity="0.5" />
      <rect x="0" y="6" width="16" height="3" rx="0.5" fill="#C9A84C" opacity="0.5" />
    </svg>
  );
}
