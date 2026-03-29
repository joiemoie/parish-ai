import type { Parish } from "@/lib/parishes";

export default function ParishCard({ parish }: { parish: Parish }) {
  const previewMasses = parish.mass_times.slice(0, 3);
  const extraCount = parish.mass_times.length - 3;

  return (
    <article className="parish-card group relative border border-gold/20 bg-navy-card hover:border-gold/40 flex flex-col">
      {/* Diamond ornament top-center */}
      <div
        aria-hidden="true"
        className="absolute -top-[5px] left-1/2 -translate-x-1/2 w-[9px] h-[9px] bg-navy-card border border-gold/35 rotate-45"
      />

      <div className="flex flex-col flex-1 p-6">
        {/* Parish name */}
        <h2 className="font-display text-gold text-base font-semibold leading-snug tracking-wide mb-1 group-hover:text-gold-light transition-colors duration-200">
          {parish.name}
        </h2>

        {/* City + address */}
        <p className="font-body text-cream-muted text-sm mb-4">
          {[parish.city, parish.address].filter(Boolean).join(" — ")}
        </p>

        <div className="gold-rule mb-4" />

        {/* Languages */}
        {parish.languages.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {parish.languages.map((lang) => (
              <span
                key={lang}
                className="font-display text-[10px] tracking-[0.15em] uppercase px-2 py-0.5 border border-crimson/50 text-crimson-light"
              >
                {lang}
              </span>
            ))}
          </div>
        )}

        {/* Mass times */}
        {previewMasses.length > 0 ? (
          <ul className="space-y-1.5 mb-4 flex-1">
            {previewMasses.map((m, i) => (
              <li key={i} className="flex items-baseline gap-2 text-sm">
                <span className="text-gold/40 text-[10px] flex-shrink-0">✦</span>
                <span className="font-body text-cream-muted leading-tight">
                  <span className="text-cream">{m.day}</span>
                  {" · "}
                  <span>{m.time}</span>
                  {m.language && m.language !== "English" && (
                    <span className="text-crimson-light ml-1 text-xs">
                      ({m.language})
                    </span>
                  )}
                  {m.notes && (
                    <span className="text-cream-dim text-xs ml-1 italic">
                      {m.notes}
                    </span>
                  )}
                </span>
              </li>
            ))}
            {extraCount > 0 && (
              <li className="font-display text-[10px] tracking-widest text-cream-dim uppercase pl-4">
                +{extraCount} more
              </li>
            )}
          </ul>
        ) : (
          <p className="font-body text-cream-dim text-sm italic flex-1 mb-4">
            Mass schedule not yet available.
          </p>
        )}

        {/* Footer row */}
        <div className="flex items-center justify-between mt-auto pt-3 border-t border-gold/10">
          {parish.phone ? (
            <span className="font-body text-xs text-cream-dim">
              {parish.phone}
            </span>
          ) : (
            <span />
          )}
          {parish.website && (
            <a
              href={parish.website}
              target="_blank"
              rel="noopener noreferrer"
              className="font-display text-[10px] tracking-[0.2em] uppercase text-gold/50 hover:text-gold transition-colors duration-200"
            >
              Visit Parish →
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
