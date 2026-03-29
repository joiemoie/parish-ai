export default function Header() {
  return (
    <header className="relative z-20 border-b border-gold/15">
      <div className="absolute inset-0 bg-navy/90 backdrop-blur-md" />
      <div className="relative max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Left: branding */}
        <div className="flex items-center gap-3">
          <CrossMark size={16} />
          <span className="font-display text-gold/80 text-xs tracking-[0.35em] uppercase">
            Diocese of San Jose
          </span>
        </div>

        {/* Right: nav */}
        <nav className="hidden md:flex items-center gap-8">
          {["Parishes", "Mass Times", "Sacraments", "About"].map((item) => (
            <a
              key={item}
              href="#"
              className="font-display text-cream-muted hover:text-gold text-xs tracking-[0.2em] uppercase transition-colors duration-200"
            >
              {item}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

function CrossMark({ size = 16 }: { size?: number }) {
  const w = size;
  const h = size * 1.35;
  const bar = size * 0.18;
  const cx = w / 2;
  const cy = h / 2;
  const armY = h * 0.3;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="#C9A84C">
      {/* vertical beam */}
      <rect x={cx - bar / 2} y={0} width={bar} height={h} rx={bar * 0.3} />
      {/* horizontal beam */}
      <rect x={0} y={armY - bar / 2} width={w} height={bar} rx={bar * 0.3} />
    </svg>
  );
}
