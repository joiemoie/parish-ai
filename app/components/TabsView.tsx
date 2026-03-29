"use client";

import { useState } from "react";
import SearchableParishGrid from "./SearchableParishGrid";
import ConfessionView from "./ConfessionView";
import type { Parish } from "@/lib/parishes";

type Tab = "mass" | "confession";

const TABS: { id: Tab; label: string; sublabel: string }[] = [
  { id: "mass", label: "Mass Times", sublabel: "Find a Mass" },
  { id: "confession", label: "Confession", sublabel: "Reconciliation" },
];

export default function TabsView({ parishes }: { parishes: Parish[] }) {
  const [tab, setTab] = useState<Tab>("mass");

  return (
    <div>
      {/* Tab bar */}
      <div className="flex mb-10 border-b border-gold/15">
        {TABS.map(({ id, label, sublabel }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className="relative group flex flex-col items-center px-10 py-4 transition-colors duration-200"
            >
              {/* Active underline */}
              <span
                className="absolute bottom-0 left-0 right-0 h-[2px] transition-all duration-300"
                style={{
                  background: active
                    ? "linear-gradient(to right, transparent, rgba(201,168,76,0.8), transparent)"
                    : "transparent",
                }}
              />

              <span
                className={`font-display text-base tracking-[0.2em] uppercase font-semibold transition-colors duration-200 ${
                  active ? "text-gold" : "text-cream-dim group-hover:text-cream"
                }`}
              >
                {label}
              </span>
              <span
                className={`font-body text-xs italic mt-0.5 transition-colors duration-200 ${
                  active ? "text-cream-muted" : "text-cream-dim/60 group-hover:text-cream-dim"
                }`}
              >
                {sublabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      {tab === "mass" && <SearchableParishGrid parishes={parishes} />}
      {tab === "confession" && <ConfessionView parishes={parishes} />}
    </div>
  );
}
