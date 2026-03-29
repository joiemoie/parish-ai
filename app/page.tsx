import { getParishes } from "@/lib/parishes";
import Header from "./components/Header";
import TabsView from "./components/TabsView";

export default function Home() {
  const parishes = getParishes();

  return (
    <div className="relative min-h-screen flex flex-col">
      <Header />

      {/* Hero */}
      <section className="relative cathedral-grid pt-20 pb-14 text-center overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at center top, rgba(201,168,76,0.07) 0%, transparent 70%)",
          }}
        />

        <div className="relative flex justify-center mb-6">
          <HeroCross />
          <div
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-gold/8"
            style={{ boxShadow: "0 0 40px rgba(201,168,76,0.08)" }}
          />
        </div>

        <h1 className="font-display text-5xl md:text-6xl font-bold text-gold tracking-[0.12em] uppercase mb-2">
          Parish Finder
        </h1>
        <p className="font-body text-cream-muted text-xl italic tracking-wide mb-2">
          Diocese of San Jose
        </p>
        <p className="font-display text-cream-dim text-xs tracking-[0.35em] uppercase mb-8">
          {parishes.length} Parishes
        </p>

        <div className="max-w-xs mx-auto flex items-center gap-3">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent to-gold/35" />
          <span className="text-gold/40 text-sm">✦</span>
          <div className="flex-1 h-px bg-gradient-to-l from-transparent to-gold/35" />
        </div>
      </section>

      {/* Main content with tabs */}
      <section className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 py-10">
        <TabsView parishes={parishes} />
      </section>

      <footer className="relative z-10 border-t border-gold/10 py-8 text-center">
        <p className="font-display text-cream-dim text-xs tracking-[0.3em] uppercase">
          Diocese of San Jose
          <span className="mx-4 text-gold/25">✦</span>
          Parish AI
        </p>
      </footer>
    </div>
  );
}

function HeroCross() {
  return (
    <svg width="52" height="72" viewBox="0 0 52 72" fill="none" aria-hidden="true">
      <rect x="21.5" y="0"  width="9" height="72" rx="1.5" fill="#C9A84C" opacity="0.15" />
      <rect x="0"    y="20" width="52" height="9"  rx="1.5" fill="#C9A84C" opacity="0.15" />
      <rect x="22.5" y="0"  width="7" height="72" rx="1"   fill="#C9A84C" />
      <rect x="0"    y="21" width="52" height="7"  rx="1"   fill="#C9A84C" />
      <rect x="24.5" y="1"  width="3" height="70" rx="0.5" fill="#E8C97A" opacity="0.35" />
      <rect x="1"    y="23" width="50" height="3"  rx="0.5" fill="#E8C97A" opacity="0.35" />
      <rect x="23" y="0"  width="6" height="6" rx="0.5" fill="#C9A84C" transform="rotate(45 26 3)"  />
      <rect x="23" y="66" width="6" height="6" rx="0.5" fill="#C9A84C" transform="rotate(45 26 69)" />
      <rect x="0"  y="21" width="6" height="6" rx="0.5" fill="#C9A84C" transform="rotate(45 3 24)"  />
      <rect x="46" y="21" width="6" height="6" rx="0.5" fill="#C9A84C" transform="rotate(45 49 24)" />
    </svg>
  );
}
