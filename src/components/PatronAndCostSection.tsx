import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calculator,
  Check,
  FileSpreadsheet,
  MinusCircle,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';

type ChartRange = 'today' | 'week';

interface RecipeProduct {
  id: string;
  name: string;
  sellPrice: number;
  recipeCost: number;
  wasteSavedPerPortion: number;
  deductionSummary: string;
}

const RECIPE_PRODUCTS: RecipeProduct[] = [
  {
    id: 'burger',
    name: 'Trüflü Smash Burger',
    sellPrice: 360,
    recipeCost: 118,
    wasteSavedPerPortion: 14,
    deductionSummary: '-160 gr Dana Köfte · -1 Adet Brioche · -20 gr Çedar',
  },
  {
    id: 'latte',
    name: 'Iced Spanish Latte',
    sellPrice: 165,
    recipeCost: 42,
    wasteSavedPerPortion: 8,
    deductionSummary: '-18 gr Espresso · -200 ml Barista Sütü · -15 ml Şurup',
  },
  {
    id: 'cheesecake',
    name: 'San Sebastian',
    sellPrice: 240,
    recipeCost: 74,
    wasteSavedPerPortion: 11,
    deductionSummary: '-1 Dilim (180 gr) · -30 gr Belçika Çikolata Sosu',
  },
];

export function PatronAndCostSection() {
  const [chartRange, setChartRange] = useState<ChartRange>('today');
  const [salesCount, setSalesCount] = useState<number>(0);
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>('burger');
  const [dailyPortions, setDailyPortions] = useState<number>(85);

  const branchData =
    chartRange === 'today'
      ? [
          { name: 'Kadıköy Merkez', amount: '₺16.420', pct: 86, color: 'bg-[#EA580C]' },
          { name: 'Moda Sahil', amount: '₺11.280', pct: 64, color: 'bg-[#2563EB]' },
          { name: 'Beşiktaş Şube', amount: '₺7.220', pct: 44, color: 'bg-[#10B981]' },
        ]
      : [
          { name: 'Kadıköy Merkez', amount: '₺114.900', pct: 92, color: 'bg-[#EA580C]' },
          { name: 'Moda Sahil', amount: '₺82.400', pct: 70, color: 'bg-[#2563EB]' },
          { name: 'Beşiktaş Şube', amount: '₺58.150', pct: 52, color: 'bg-[#10B981]' },
        ];

  const selectedProduct =
    RECIPE_PRODUCTS.find((p) => p.id === selectedRecipeId) ?? RECIPE_PRODUCTS[0];

  const unitProfit = selectedProduct.sellPrice - selectedProduct.recipeCost;
  const marginPct = Math.round((unitProfit / selectedProduct.sellPrice) * 100);
  const monthlyNetProfit = unitProfit * dailyPortions * 30;
  const monthlyWastePrevention = selectedProduct.wasteSavedPerPortion * dailyPortions * 30;

  const espressoLeftKg = Math.max(0.4, Number((1.8 - salesCount * 0.25).toFixed(2)));
  const milkLeftLiters = Math.max(12, Number((44 - salesCount * 0.8).toFixed(1)));
  const burgerLeftCount = Math.max(40, 128 - salesCount);

  const formatTL = (val: number) =>
    new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <section
      id="chefos-patron"
      className="bg-gradient-to-b from-[#F8FAFC] to-[#FFF7ED]/30 border-b border-slate-200/80 py-16 lg:py-24 overflow-hidden"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        {/* 3. ChefOS Patron — İki Kolonlu Özel Vitrin Bölümü */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Sol Kolon: Gerçekçi iPhone Telefon Kasası + Ambient Blur Halo */}
          <div className="lg:col-span-5 relative">
            <div
              aria-hidden="true"
              className="absolute -inset-6 bg-gradient-to-tr from-orange-200/40 to-blue-200/40 blur-3xl rounded-full pointer-events-none"
            />

            <div className="relative max-w-[360px] mx-auto bg-[#0F172A] rounded-[46px] p-3.5 shadow-[0_25px_60px_rgba(15,23,42,0.18)] border border-slate-700/80">
              <div className="bg-[#F8FAFC] rounded-[34px] overflow-hidden">
                {/* Dynamic Island + Top Header */}
                <div className="bg-white px-5 pt-3 pb-4 border-b border-slate-200/80">
                  <div className="w-24 h-4 bg-[#0F172A] rounded-full mx-auto mb-4" />
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                        ChefOS Patron
                      </p>
                      <p className="text-base font-extrabold text-[#0F172A]">Yönetici Özeti</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-[11px] font-bold text-[#10B981]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                      Canlı
                    </span>
                  </div>
                </div>

                {/* iPhone KPI Cards */}
                <div className="p-4 space-y-3">
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
                    <p className="text-xs font-semibold text-[#475569]">Anlık Kasa:</p>
                    <p className="font-mono text-3xl font-extrabold text-[#0F172A] tabular-nums mt-0.5">
                      ₺34.920
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
                      <p className="text-[11px] font-semibold text-[#475569]">Açık Masa:</p>
                      <p className="font-mono text-2xl font-extrabold text-[#0F172A] mt-1 tabular-nums">
                        18
                      </p>
                    </div>

                    <div className="bg-emerald-50/80 rounded-2xl border border-emerald-200 p-3.5">
                      <p className="text-[11px] font-semibold text-[#10B981]">İptal / İkram:</p>
                      <p className="font-mono text-lg font-extrabold text-[#10B981] mt-1 tabular-nums">
                        ₺0
                      </p>
                      <p className="text-[11px] font-bold text-[#10B981]">(Tam Kontrol)</p>
                    </div>
                  </div>

                  {/* Şube Bazlı Canlı Satış Grafiği */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                    <div className="flex items-center justify-between gap-2 mb-3.5">
                      <p className="text-xs font-extrabold text-[#0F172A]">
                        Şube Bazlı Canlı Satış
                      </p>
                      <div className="inline-flex rounded-lg bg-[#F8FAFC] p-0.5 border border-slate-200/80">
                        <button
                          type="button"
                          onClick={() => setChartRange('today')}
                          className={`px-2 py-1 text-[10px] font-bold rounded-md cursor-pointer ${
                            chartRange === 'today'
                              ? 'bg-[#0F172A] text-white'
                              : 'text-[#475569]'
                          }`}
                        >
                          Bugün
                        </button>
                        <button
                          type="button"
                          onClick={() => setChartRange('week')}
                          className={`px-2 py-1 text-[10px] font-bold rounded-md cursor-pointer ${
                            chartRange === 'week'
                              ? 'bg-[#0F172A] text-white'
                              : 'text-[#475569]'
                          }`}
                        >
                          Hafta
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {branchData.map((branch) => (
                        <div key={branch.name}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-semibold text-[#475569]">{branch.name}</span>
                            <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                              {branch.amount}
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${branch.color}`}
                              style={{ width: `${branch.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sağ Kolon: Başlık + 3 Vurucu Madde */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-sm font-bold text-[#EA580C]">
                ChefOS Patron — Dükkanda Olmasanız Bile Kontrol Sizde
              </p>
              <h2
                className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]"
                style={{ textWrap: 'balance' }}
              >
                Tatile Çıksanız Bile Kasanız Cebinizde
              </h2>
              <p className="mt-4 text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl">
                Kasanın başında durmanıza gerek yok. Tüm şubelerinizin anlık satışlarını,
                personel işlemlerini ve gün sonu raporlarını telefonunuzdan anlık takip edin.
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] hover:-translate-y-1 transition-all duration-300 flex items-start gap-4">
                <span className="w-11 h-11 rounded-2xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">Anlık Ciro Takibi</h3>
                  <p className="mt-1 text-sm text-[#475569]">
                    Tüm şubelerinizin anlık cirosunu, açık masalarını ve nakit/kart dağılımını
                    saniyesi saniyesine izleyin.
                  </p>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] hover:-translate-y-1 transition-all duration-300 flex items-start gap-4">
                <span className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#10B981] flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">
                    Personel İptal / İkram Bildirimleri
                  </h3>
                  <p className="mt-1 text-sm text-[#475569]">
                    Kasada veya masada yapılan her iptal, ikram ve indirim işlemi anında
                    telefonunuza bildirim olarak düşer.
                  </p>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] hover:-translate-y-1 transition-all duration-300 flex items-start gap-4">
                <span className="w-11 h-11 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">
                    Gün Sonu Z Raporu Özeti
                  </h3>
                  <p className="mt-1 text-sm text-[#475569]">
                    Kasa kapanışında nakit, POS, yemek kartı ve online paket servis gelirlerini
                    tek özet ekranda görün.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Kayıp-Kaçak ve Reçete Maliyet Kontrolü Vurgu Kartı */}
        <div className="mt-16 lg:mt-20 bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] p-8 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Sol Taraf */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-xs font-bold text-[#10B981] mb-3">
                  <ShieldCheck className="w-4 h-4" />
                  <span>KÂRLILIK KORUMA ALTYAPISI</span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
                  Kayıp-Kaçak ve Reçete Maliyet Kontrolü
                </h3>
                <p className="mt-3 text-base text-[#475569] leading-relaxed">
                  Satılan her kahve ve yemekten reçetedeki gramajlar stoktan otomatik düşer. Fire,
                  gramaj sapması ve kritik stok eksikleri anında karşınıza çıkar.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSalesCount((c) => c + 1)}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#0F172A] hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  <MinusCircle className="w-4 h-4 text-[#EA580C]" />
                  <span>Örnek Satış Yap (1× Latte + 1× Burger)</span>
                </button>
                {salesCount > 0 && (
                  <span className="text-xs font-bold text-[#10B981]">
                    ✓ {salesCount} satış reçeteden düşüldü
                  </span>
                )}
              </div>

              <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 divide-y divide-slate-200/80 overflow-hidden">
                <div className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">Dana Köfte (160 gr)</p>
                    <p className="font-mono text-xs text-[#475569]">{burgerLeftCount} Porsiyon</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#10B981]">
                    <Check className="w-3.5 h-3.5" />
                    Stok Tamam
                  </span>
                </div>

                <div className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">Barista Sütü</p>
                    <p className="font-mono text-xs text-[#475569]">{milkLeftLiters} Litre</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#10B981]">
                    <Check className="w-3.5 h-3.5" />
                    Stok Tamam
                  </span>
                </div>

                <div className="px-5 py-3.5 flex items-center justify-between gap-4 bg-[#FFF7ED]">
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">Espresso Çekirdeği</p>
                    <p className="font-mono text-xs text-[#475569]">{espressoLeftKg} Kg kaldı</p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-100 text-xs font-bold text-[#EA580C]">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Kritik Stok Uyarısı
                  </span>
                </div>
              </div>
            </div>

            {/* Sağ Taraf: Net Kâr Marjı Hesaplama Simülasyonu */}
            <div className="lg:col-span-6 bg-[#F8FAFC] border border-slate-200/80 rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                    <Calculator className="w-5 h-5" />
                  </span>
                  <div>
                    <h4 className="text-base font-extrabold text-[#0F172A]">
                      Net Kâr Marjı Hesaplama Simülasyonu
                    </h4>
                    <p className="text-xs text-[#475569]">Ürün seçin ve günlük adedi ayarlayın</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {RECIPE_PRODUCTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedRecipeId(item.id)}
                    className={`px-3.5 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                      selectedRecipeId === item.id
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-[#475569] border-slate-200/80 hover:text-[#0F172A]'
                    }`}
                  >
                    {item.name}
                  </button>
                ))}
              </div>

              <div className="text-xs font-mono text-[#475569] bg-white border border-slate-200/80 rounded-2xl px-4 py-3">
                Reçete: {selectedProduct.deductionSummary}
              </div>

              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <label htmlFor="portion-slider" className="font-bold text-[#0F172A]">
                    Günlük Satış Adedi
                  </label>
                  <span className="font-mono font-extrabold text-[#EA580C]">
                    {dailyPortions} adet / gün
                  </span>
                </div>
                <input
                  id="portion-slider"
                  type="range"
                  min={20}
                  max={250}
                  step={5}
                  value={dailyPortions}
                  onChange={(e) => setDailyPortions(Number(e.target.value))}
                  className="w-full accent-[#EA580C] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
                  <p className="text-[11px] text-[#475569]">Satış Fiyatı</p>
                  <p className="font-mono text-lg font-extrabold text-[#0F172A] mt-0.5 tabular-nums">
                    {formatTL(selectedProduct.sellPrice)}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
                  <p className="text-[11px] text-[#475569]">Reçete Maliyeti</p>
                  <p className="font-mono text-lg font-extrabold text-[#475569] mt-0.5 tabular-nums">
                    {formatTL(selectedProduct.recipeCost)}
                  </p>
                </div>
                <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-3.5">
                  <p className="text-[11px] font-bold text-[#10B981]">Net Kâr Marjı</p>
                  <p className="font-mono text-lg font-extrabold text-[#10B981] mt-0.5 tabular-nums">
                    %{marginPct}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-[#475569]">Tahmini Aylık Net Ürün Kârı</p>
                  <p className="font-mono text-2xl font-extrabold text-[#0F172A] tabular-nums">
                    {formatTL(monthlyNetProfit)}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs font-bold text-[#10B981]">Önlenen Fire / Kayıp-Kaçak</p>
                  <p className="font-mono text-base font-extrabold text-[#10B981] tabular-nums">
                    +{formatTL(monthlyWastePrevention)} / ay
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
