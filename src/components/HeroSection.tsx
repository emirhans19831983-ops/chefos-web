import { FormEvent, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChefHat,
  Coffee,
  LayoutGrid,
  PhoneCall,
  Receipt,
  Utensils,
  WifiOff,
  Zap,
} from 'lucide-react';
import { submitChefosLead } from '../config/webhook';

interface HeroSectionProps {
  onStartDemo: () => void;
  onOpenLiveDemo: () => void;
}

interface SimpleTableCard {
  id: string;
  name: string;
  amount: string;
  statusLabel: string;
  tone: 'occupied' | 'free' | 'bill' | 'preparing';
}

const HERO_POS_TABLES: SimpleTableCard[] = [
  {
    id: 'masa-01',
    name: 'Masa 01',
    amount: '₺840',
    statusLabel: 'Dolu Masa',
    tone: 'occupied',
  },
  {
    id: 'masa-02',
    name: 'Masa 02',
    amount: 'Müsait',
    statusLabel: 'Boş Masa',
    tone: 'free',
  },
  {
    id: 'bahce-04',
    name: 'Bahçe 04',
    amount: '₺1.420',
    statusLabel: 'Hesap İstedi',
    tone: 'bill',
  },
  {
    id: 'teras-01',
    name: 'Teras 01',
    amount: '₺590',
    statusLabel: 'Hazırlanıyor',
    tone: 'preparing',
  },
];

export function HeroSection({ onStartDemo, onOpenLiveDemo }: HeroSectionProps) {
  const [selectedId, setSelectedId] = useState<string>('bahce-04');
  const [activeZone, setActiveZone] = useState<string>('Tümü');
  const [paidIds, setPaidIds] = useState<Record<string, boolean>>({});

  // Quick single-line phone capture state
  const [quickPhone, setQuickPhone] = useState('');
  const [quickError, setQuickError] = useState<string | null>(null);
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const [quickSubmitted, setQuickSubmitted] = useState(false);

  const selectedTable =
    HERO_POS_TABLES.find((t) => t.id === selectedId) ?? HERO_POS_TABLES[0];

  const handleMarkPaid = (id: string) => {
    setPaidIds((prev) => ({ ...prev, [id]: true }));
  };

  const handleQuickSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const digits = quickPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      setQuickError('Lütfen geçerli bir telefon numarası girin (örn. 05XX XXX XX XX).');
      return;
    }

    setQuickError(null);
    setQuickSubmitting(true);

    await submitChefosLead({
      isletmeAdi: 'Hızlı Arama Talebi (Hero)',
      yetkiliAdi: 'Belirtilmedi',
      telefon: quickPhone.trim(),
      isletmeTuru: 'Hızlı Başvuru',
      secilenPaket: 'ChefOS Pro',
      kaynak: 'hero-hizli-baslangic',
      tarih: new Date().toISOString(),
    });

    setQuickSubmitting(false);
    setQuickSubmitted(true);
  };

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-gradient-to-b from-white via-[#FFF7ED]/35 to-[#F8FAFC] border-b border-slate-200/80"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-12 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFF6FF] border border-blue-200/70 text-xs font-bold text-[#2563EB] mb-5">
              <span>Yeni Nesil Bulut Restoran &amp; Kafe POS</span>
            </div>

            <h1
              className="font-display font-extrabold tracking-tight text-[#0F172A] leading-[1.06]"
              style={{ fontSize: 'clamp(2.35rem, 4.2vw, 3.65rem)', textWrap: 'balance' }}
            >
              Kafenizi ve Restoranınızı Tek Ekrandan Yönetin.
            </h1>

            <p className="mt-5 text-lg sm:text-xl text-[#475569] leading-relaxed max-w-xl">
              Pahalı POS cihazlarına servet ödemeyin. İnternetiniz kesilse bile tablet, telefon
              veya bilgisayarınızdan sipariş alın, mutfağa iletin, hesabı kapatın.
            </p>

            {/* Primary + Live Demo Secondary CTA */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onStartDemo}
                className="inline-flex items-center gap-2.5 px-7 py-4 text-base font-bold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-2xl shadow-sm transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>15 Gün Ücretsiz Dene</span>
                <ArrowRight className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={onOpenLiveDemo}
                className="inline-flex items-center gap-2 px-6 py-4 text-base font-bold text-[#0F172A] bg-white hover:bg-[#F8FAFC] border border-slate-200/80 rounded-2xl shadow-[0_10px_30px_rgba(15,23,42,0.05)] transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Zap className="w-5 h-5 text-[#EA580C]" />
                <span>Canlı Demoyu Test Et</span>
              </button>
            </div>

            {/* Single-line Quick Lead Box */}
            <div className="mt-6 max-w-xl">
              {quickSubmitted ? (
                <div
                  role="status"
                  className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 text-sm font-semibold text-[#10B981]">
                    <Check className="w-5 h-5 shrink-0" />
                    <span className="text-[#0F172A]">
                      Numaranız alındı! Uzman ekibimiz ücretsiz kurulum için hemen sizi arayacak.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickPhone('');
                      setQuickSubmitted(false);
                    }}
                    className="text-xs font-bold text-[#475569] hover:text-[#0F172A] shrink-0 cursor-pointer"
                  >
                    Değiştir
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleQuickSubmit}
                  noValidate
                  className="bg-white border border-slate-200/80 rounded-2xl p-1.5 shadow-[0_20px_50px_rgba(15,23,42,0.06)] flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                >
                  <div className="flex items-center gap-2.5 px-3.5 py-2 flex-1 min-w-0">
                    <PhoneCall className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <label htmlFor="hero-quick-phone" className="sr-only">
                      Telefon Numaranız
                    </label>
                    <input
                      id="hero-quick-phone"
                      type="tel"
                      value={quickPhone}
                      onChange={(e) => {
                        setQuickPhone(e.target.value);
                        if (quickError) setQuickError(null);
                      }}
                      placeholder="Telefon Numaranız (05XX...)"
                      className="w-full text-sm font-medium text-[#0F172A] placeholder:text-slate-400 bg-transparent focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={quickSubmitting}
                    className="px-5 py-3 text-sm font-bold text-white bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-70 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {quickSubmitting ? 'Gönderiliyor...' : 'Sizi Arayalım / Ücretsiz Dene'}
                  </button>
                </form>
              )}

              {quickError && (
                <p role="alert" className="mt-2 text-xs font-semibold text-red-700">
                  {quickError}
                </p>
              )}
            </div>

            {/* 3 Trust Badges */}
            <ul className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm font-semibold text-[#0F172A]">
              <li className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                <span>İnternet Kesilse Bile Çalışır (Offline)</span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                <span>Sınırsız Masa &amp; Şube</span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                <span>30 Dakikada Kurulum</span>
              </li>
            </ul>
          </div>

          {/* Right Column: Realistic Dark-Bezel iPad Hardware Mockup + Ambient Blur Halo */}
          <div className="lg:col-span-6 relative">
            {/* Ambient SaaS Halo */}
            <div
              aria-hidden="true"
              className="absolute -inset-6 bg-gradient-to-tr from-orange-200/40 to-blue-200/40 blur-3xl rounded-full pointer-events-none"
            />

            {/* Realistic Dark Bezel iPad Hardware Frame */}
            <div className="relative bg-[#0F172A] rounded-[34px] p-3.5 sm:p-4 shadow-[0_25px_60px_rgba(15,23,42,0.18)] border border-slate-700/80">
              {/* Top Camera Dot */}
              <div className="flex justify-center mb-2">
                <span className="w-2 h-2 rounded-full bg-slate-700 inline-block" />
              </div>

              <div className="bg-white rounded-[22px] overflow-hidden border border-slate-200/60 flex flex-col sm:flex-row">
                {/* Sleek Left Sidebar inside iPad */}
                <aside className="sm:w-32 bg-[#F8FAFC] border-b sm:border-b-0 sm:border-r border-slate-200/80 p-3 flex sm:flex-col justify-between gap-2 shrink-0">
                  <div className="flex sm:flex-col gap-1.5 overflow-x-auto">
                    <div className="hidden sm:flex items-center gap-1.5 px-2 pb-2 mb-1 border-b border-slate-200/80">
                      <ChefHat className="w-4 h-4 text-[#EA580C]" />
                      <span className="text-xs font-extrabold text-[#0F172A]">ChefOS POS</span>
                    </div>
                    {[
                      { label: 'Tümü', icon: LayoutGrid },
                      { label: 'Salon', icon: Coffee },
                      { label: 'Bahçe', icon: Utensils },
                      { label: 'Kasa', icon: Receipt },
                    ].map((zone) => {
                      const ZIcon = zone.icon;
                      const active = activeZone === zone.label;
                      return (
                        <button
                          key={zone.label}
                          type="button"
                          onClick={() => setActiveZone(zone.label)}
                          className={`inline-flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#EA580C] text-white'
                              : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
                          }`}
                        >
                          <ZIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{zone.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="hidden sm:flex items-center gap-1.5 px-2 pt-2 text-[11px] font-semibold text-[#10B981]">
                    <WifiOff className="w-3.5 h-3.5" />
                    <span>Offline Hazır</span>
                  </div>
                </aside>

                {/* Main iPad Workspace */}
                <div className="flex-1 p-5 sm:p-6">
                  {/* Top Live Revenue Counter */}
                  <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200/80">
                    <div>
                      <p className="text-xs font-semibold text-[#475569]">Bugünkü Ciro:</p>
                      <p className="font-mono text-2xl sm:text-3xl font-extrabold text-[#0F172A] tabular-nums mt-0.5">
                        ₺24.850
                      </p>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/70 text-xs font-bold text-[#10B981]">
                      <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                      <span>Kasa Aktif</span>
                    </span>
                  </div>

                  {/* 4 Colored Table Cards: Occupied=Coral, Free=Light Green, Bill=Yellow Badge, Preparing=Sky Blue */}
                  <div className="mt-5 grid grid-cols-2 gap-3.5">
                    {HERO_POS_TABLES.map((table) => {
                      const isPaid = Boolean(paidIds[table.id]);
                      const isSelected = selectedTable.id === table.id;

                      const cardTone = isPaid
                        ? 'bg-emerald-50/75 border-emerald-200'
                        : table.tone === 'occupied'
                          ? 'bg-[#FFF7ED] border-orange-200'
                          : table.tone === 'free'
                            ? 'bg-emerald-50/75 border-emerald-200'
                            : table.tone === 'bill'
                              ? 'bg-amber-50/70 border-amber-200'
                              : 'bg-[#EFF6FF] border-blue-200';

                      const badgeTone = isPaid
                        ? 'bg-white text-[#10B981] border border-emerald-200'
                        : table.tone === 'occupied'
                          ? 'bg-[#EA580C] text-white'
                          : table.tone === 'free'
                            ? 'bg-[#10B981] text-white'
                            : table.tone === 'bill'
                              ? 'bg-amber-400 text-[#0F172A]'
                              : 'bg-[#2563EB] text-white';

                      return (
                        <button
                          key={table.id}
                          type="button"
                          onClick={() => setSelectedId(table.id)}
                          className={`p-4 rounded-2xl border text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${cardTone} ${
                            isSelected ? 'ring-2 ring-[#0F172A] shadow-sm' : ''
                          }`}
                        >
                          <p className="text-sm font-bold text-[#0F172A]">{table.name}</p>
                          <p className="mt-2 font-mono text-xl sm:text-2xl font-extrabold text-[#0F172A] tabular-nums">
                            {isPaid ? 'Müsait' : table.amount}
                          </p>
                          <span
                            className={`mt-2.5 inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badgeTone}`}
                          >
                            {isPaid ? 'Ödeme Alındı' : table.statusLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Bottom Interactive Payment Bar */}
                  <div className="mt-5 pt-4 border-t border-slate-200/80 flex items-center justify-between gap-3">
                    <p className="text-xs sm:text-sm font-bold text-[#0F172A]">
                      {selectedTable.name}
                      <span className="font-medium text-[#475569]">
                        {' '}
                        ·{' '}
                        {paidIds[selectedTable.id]
                          ? 'Hesap Kapatıldı'
                          : selectedTable.statusLabel}
                      </span>
                    </p>

                    {selectedTable.tone !== 'free' && !paidIds[selectedTable.id] ? (
                      <button
                        type="button"
                        onClick={() => handleMarkPaid(selectedTable.id)}
                        className="px-4 py-2 text-xs font-bold text-white bg-[#10B981] hover:bg-emerald-600 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Ödemeyi Al
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenLiveDemo}
                        className="px-3 py-1.5 text-xs font-bold text-[#EA580C] hover:text-[#C2410C] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Tam Ekran Dene →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
