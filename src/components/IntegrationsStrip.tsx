import {
  CheckCircle2,
  Cpu,
  FileText,
  Headphones,
  ShieldCheck,
  ShoppingBag,
  Store,
  UtensilsCrossed,
  Zap,
} from 'lucide-react';

interface IntegrationItem {
  name: string;
  subtitle: string;
  badgeColor: string;
  icon: 'yemeksepeti' | 'getir' | 'trendyol' | 'migros' | 'okc' | 'efatura';
}

const INTEGRATIONS: IntegrationItem[] = [
  {
    name: 'Yemeksepeti',
    subtitle: 'Otomatik Sipariş Aktarımı',
    badgeColor: 'bg-rose-50 text-rose-600 border-rose-200/70',
    icon: 'yemeksepeti',
  },
  {
    name: 'GetirYemek',
    subtitle: 'Tek Ekranda Kurye Takibi',
    badgeColor: 'bg-violet-50 text-violet-700 border-violet-200/70',
    icon: 'getir',
  },
  {
    name: 'Trendyol Go',
    subtitle: 'Anlık Menü & Fiyat Eşitleme',
    badgeColor: 'bg-[#FFF7ED] text-[#EA580C] border-orange-200/70',
    icon: 'trendyol',
  },
  {
    name: 'Migros Yemek',
    subtitle: 'Doğrudan Mutfağa Fiş',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200/70',
    icon: 'migros',
  },
  {
    name: 'Yeni Nesil ÖKC',
    subtitle: 'Beko · Ingenico · Pavo · Verifone',
    badgeColor: 'bg-[#EFF6FF] text-[#2563EB] border-blue-200/70',
    icon: 'okc',
  },
  {
    name: 'E-Fatura Entegrasyonu',
    subtitle: 'GİB e-Fatura & e-Arşiv',
    badgeColor: 'bg-emerald-50 text-[#10B981] border-emerald-200/70',
    icon: 'efatura',
  },
];

function IntegrationIcon({ kind }: { kind: IntegrationItem['icon'] }) {
  switch (kind) {
    case 'yemeksepeti':
      return <UtensilsCrossed className="w-5 h-5" />;
    case 'getir':
      return <Zap className="w-5 h-5" />;
    case 'trendyol':
      return <ShoppingBag className="w-5 h-5" />;
    case 'migros':
      return <Store className="w-5 h-5" />;
    case 'okc':
      return <Cpu className="w-5 h-5" />;
    case 'efatura':
      return <FileText className="w-5 h-5" />;
  }
}

export function IntegrationsStrip() {
  return (
    <section
      aria-label="Platform ve ödeme entegrasyonları"
      className="bg-white border-b border-slate-200/80 py-12 lg:py-14"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <p className="text-center text-sm sm:text-base font-extrabold tracking-tight text-[#0F172A] mb-8">
          Popüler Sipariş Kanalları ve Ödeme Sistemleriyle Tam Uyumlu
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {INTEGRATIONS.map((item) => (
            <div
              key={item.name}
              className="p-5 rounded-3xl bg-[#F8FAFC] border border-slate-200/80 shadow-[0_12px_30px_rgba(15,23,42,0.04)] hover:-translate-y-1 transition-all duration-300 flex flex-col items-start gap-3"
            >
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.badgeColor}`}
              >
                <IntegrationIcon kind={item.icon} />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[#0F172A] leading-snug">{item.name}</p>
                <p className="text-xs text-[#475569] mt-0.5 leading-snug">{item.subtitle}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Kurumsal Altyapı ve Operasyon Güvence Şeridi */}
        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs sm:text-sm font-semibold text-[#475569]">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
            <span>%99.98 Bulut Kesintisizlik Garantisi</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" />
            <span>Otel Oda Hesabı &amp; Sadakat Puan Desteği</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <Headphones className="w-4 h-4 text-[#EA580C] shrink-0" />
            <span>7/24 İstanbul Merkezli Canlı Teknik Destek</span>
          </span>
        </div>
      </div>
    </section>
  );
}
