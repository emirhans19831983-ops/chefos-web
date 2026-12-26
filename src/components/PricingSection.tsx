import { useState } from 'react';
import { Check } from 'lucide-react';

interface PricingSectionProps {
  onSelectPackage: (packageName: string) => void;
}

type BillingPeriod = 'monthly' | 'annual';

interface PricingPlan {
  id: string;
  selectValue: string;
  kicker: string;
  name: string;
  audience: string;
  monthlyPrice: number;
  annualPrice: number;
  featured?: boolean;
  features: string[];
}

const PLANS: PricingPlan[] = [
  {
    id: 'baslangic',
    selectValue: 'ChefOS Başlangıç',
    kicker: '01 · Butik Kafeler',
    name: 'ChefOS Başlangıç',
    audience: 'Tek şubeli kafe ve hızlı satış noktaları için sade başlangıç.',
    monthlyPrice: 1190,
    annualPrice: 950,
    features: [
      'Sınırsız Masa Kapasitesi',
      'Sınırsız Ürün ve Kategori Ekleme',
      'Hızlı Adisyon & Parçalı Hesap',
      'İnternetsiz (Offline) Çalışma Desteği',
      '7/24 Canlı Teknik Destek',
    ],
  },
  {
    id: 'pro',
    selectValue: 'ChefOS Pro',
    kicker: '02 · Tam Otomasyon',
    name: 'ChefOS Pro',
    audience: 'QR menü, mutfak ekranı ve stok takibiyle tam kontrol isteyen işletmeler.',
    monthlyPrice: 1890,
    annualPrice: 1510,
    featured: true,
    features: [
      'Sınırsız Masa Kapasitesi',
      'QR Dijital Menü & Masadan Sipariş',
      'Mutfak ve Bar Ekranı (KDS)',
      'Otomatik Stok, Reçete ve Maliyet',
      'Cep Telefonundan Canlı Ciro Takibi',
    ],
  },
  {
    id: 'kurumsal',
    selectValue: 'ChefOS Zincir / Kurumsal',
    kicker: '03 · Çok Şubeli Markalar',
    name: 'ChefOS Zincir / Kurumsal',
    audience: 'Tüm şubelerini tek merkezden yöneten restoran ve kafe grupları.',
    monthlyPrice: 3190,
    annualPrice: 2550,
    features: [
      'Sınırsız Masa Kapasitesi (Tüm Şubeler)',
      'ChefOS Pro paketindeki tüm özellikler',
      'Merkezi Çoklu Şube Yönetimi',
      'Özel API & Muhasebe Entegrasyonu',
      'Özel Müşteri Temsilcisi',
    ],
  },
];

export function PricingSection({ onSelectPackage }: PricingSectionProps) {
  const [period, setPeriod] = useState<BillingPeriod>('annual');

  const formatPrice = (val: number) =>
    new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <section id="paketler" className="bg-white border-b border-slate-200/80 py-16 lg:py-24">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
          <div className="max-w-xl">
            <h2
              className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]"
              style={{ textWrap: 'balance' }}
            >
              Şeffaf Paketler, Sınırsız Masa Kapasitesi
            </h2>
            <p className="mt-3 text-base text-[#475569]">
              Hiçbir pakette masa sınırı yoktur. 15 gün ücretsiz deneyip karar verin.
            </p>
          </div>

          {/* Monthly / Annual %20 Toggle */}
          <div
            role="group"
            aria-label="Ödeme periyodu seçimi"
            className="inline-flex p-1.5 bg-[#F8FAFC] border border-slate-200/80 rounded-2xl self-start lg:self-auto"
          >
            <button
              type="button"
              onClick={() => setPeriod('monthly')}
              className={`px-4 py-2.5 text-sm font-bold rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                period === 'monthly'
                  ? 'bg-[#0F172A] text-white shadow-sm'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Aylık Ödeme
            </button>
            <button
              type="button"
              onClick={() => setPeriod('annual')}
              className={`px-4 py-2.5 text-sm font-bold rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                period === 'annual'
                  ? 'bg-[#0F172A] text-white shadow-sm'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Yıllık (%20 İndirimli)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-stretch">
          {PLANS.map((plan) => {
            const currentPrice = period === 'annual' ? plan.annualPrice : plan.monthlyPrice;
            const isFeatured = Boolean(plan.featured);

            return (
              <article
                key={plan.id}
                className={`relative rounded-3xl p-8 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 ${
                  isFeatured
                    ? 'bg-white text-[#0F172A] border-2 border-[#EA580C] shadow-[0_20px_50px_rgba(234,88,12,0.12)] ring-4 ring-[#FFF7ED]'
                    : 'bg-[#F8FAFC] text-[#0F172A] border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)]'
                }`}
              >
                {isFeatured && (
                  <div className="absolute -top-3.5 left-8 px-4 py-1 rounded-full bg-[#EA580C] text-white text-xs font-bold shadow-sm tracking-wide">
                    En Çok Tercih Edilen
                  </div>
                )}

                <div>
                  <p
                    className={`text-xs font-mono font-bold ${
                      isFeatured ? 'text-[#EA580C]' : 'text-[#2563EB]'
                    }`}
                  >
                    {plan.kicker}
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-extrabold text-[#0F172A]">
                    {plan.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">{plan.audience}</p>

                  <div className="mt-6 pt-6 border-t border-slate-200/80">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-3xl sm:text-4xl font-extrabold tabular-nums text-[#0F172A]">
                        {formatPrice(currentPrice)}
                      </span>
                      <span className="text-sm text-[#475569]">/ ay + KDV</span>
                    </div>
                  </div>

                  <ul className="mt-6 space-y-3 text-sm">
                    {plan.features.map((feat, index) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#10B981]" />
                        <span
                          className={
                            index === 0 ? 'font-bold text-[#0F172A]' : 'text-[#475569]'
                          }
                        >
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => onSelectPackage(plan.selectValue)}
                    className={`w-full py-3.5 px-4 text-sm font-bold rounded-2xl transition-colors cursor-pointer ${
                      isFeatured
                        ? 'bg-[#EA580C] hover:bg-[#C2410C] text-white shadow-sm'
                        : 'bg-[#0F172A] hover:bg-slate-800 text-white'
                    }`}
                  >
                    15 Gün Ücretsiz Dene
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
