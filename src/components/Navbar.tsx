import { useState } from 'react';
import { ChefHat, LogIn, Menu, X, Zap } from 'lucide-react';

interface NavbarProps {
  onFreeTrial: () => void;
  onOpenLiveDemo: () => void;
  onOpenPanelLogin: () => void;
}

export function Navbar({
  onFreeTrial,
  onOpenLiveDemo,
  onOpenPanelLogin,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Neler Yapabilirsiniz?', href: '#neler-yapabilirsiniz' },
    { label: 'Paketler', href: '#paketler' },
    { label: 'S.S.S.', href: '#sss' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: ChefOS Logo */}
        <a
          href="#top"
          className="flex items-center gap-2.5 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EA580C]"
        >
          <span className="w-9 h-9 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shrink-0 shadow-sm">
            <ChefHat className="w-5 h-5" />
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight text-[#0F172A] whitespace-nowrap">
            ChefOS
          </span>
        </a>

        {/* Center: Clean Navigation Links */}
        <nav aria-label="Ana gezinme" className="hidden lg:flex items-center gap-7">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-semibold text-[#475569] hover:text-[#0F172A] transition-colors duration-150 whitespace-nowrap shrink-0 py-1"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right: Panel Girişi + Live Demo + Primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPanelLogin}
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold text-[#475569] hover:text-[#0F172A] rounded-xl hover:bg-[#F8FAFC] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-4 h-4 text-[#2563EB]" />
            <span>Panel Girişi</span>
          </button>

          <button
            type="button"
            onClick={onOpenLiveDemo}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#0F172A] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200/80 rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Zap className="w-4 h-4 text-[#EA580C]" />
            <span>Canlı Demoyu Test Et</span>
          </button>

          <button
            type="button"
            onClick={onFreeTrial}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl shadow-sm transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            15 Gün Ücretsiz Dene
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-slate-200 bg-white text-[#0F172A] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200/80 bg-white px-5 py-4 space-y-1">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block py-2.5 text-sm font-semibold text-[#475569] hover:text-[#0F172A]"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenPanelLogin();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-3 px-4 text-sm font-semibold text-[#0F172A] bg-[#EFF6FF] border border-blue-200/70 rounded-xl cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-[#2563EB]" />
              <span>Panel Girişi</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenLiveDemo();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-3 px-4 text-sm font-semibold text-[#0F172A] bg-[#F8FAFC] border border-slate-200 rounded-xl cursor-pointer"
            >
              <Zap className="w-4 h-4 text-[#EA580C]" />
              <span>Canlı Demoyu Test Et</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onFreeTrial();
              }}
              className="w-full py-3 px-4 text-sm font-bold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl cursor-pointer"
            >
              15 Gün Ücretsiz Dene
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
