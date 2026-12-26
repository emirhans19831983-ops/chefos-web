import { useState } from 'react';
import {
  Bike,
  Check,
  Clock,
  CreditCard,
  Plus,
  QrCode,
  Smartphone,
  TrendingUp,
  UserCheck,
} from 'lucide-react';

type ShowcaseTab = 'qr' | 'kasa' | 'mutfak' | 'garson' | 'kurye' | 'ciro';

export function ValueStripAndShowcase() {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('qr');
  const [qrOrdered, setQrOrdered] = useState(false);
  const [splitPaid, setSplitPaid] = useState(false);
  const [kdsDone, setKdsDone] = useState(false);
  const [waiterSent, setWaiterSent] = useState(false);
  const [courierDispatched, setCourierDispatched] = useState(false);

  return (
    <>
      {/* 3. Büyük Rakamlarla 3 Net Değer Kartı */}
      <section className="bg-[#F8FAFC] border-b border-slate-200/80 py-14 lg:py-16">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-8 rounded-3xl bg-white border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] hover:-translate-y-1 transition-all duration-300">
              <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mb-4 font-mono text-sm font-extrabold">
                0₺
              </div>
              <p className="font-display font-mono text-4xl sm:text-5xl font-extrabold text-[#0F172A] tabular-nums">
                0 ₺
              </p>
              <h2 className="mt-3 text-lg font-extrabold text-[#0F172A]">Donanım Masrafı</h2>
              <p className="mt-1.5 text-sm text-[#475569]">
                Mevcut tablet, telefon veya bilgisayarınızla çalışır.
              </p>
            </div>

            <div className="p-8 rounded-3xl bg-white border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] hover:-translate-y-1 transition-all duration-300">
              <div className="w-11 h-11 rounded-2xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center mb-4">
                <Clock className="w-5 h-5" />
              </div>
              <p className="font-display font-mono text-4xl sm:text-5xl font-extrabold text-[#EA580C] tabular-nums">
                30 Dk
              </p>
              <h2 className="mt-3 text-lg font-extrabold text-[#0F172A]">Hızlı Kurulum</h2>
              <p className="mt-1.5 text-sm text-[#475569]">
                Menünüzü ve masa planınızı uzmanlarımız yükler.
              </p>
            </div>

            <div className="p-8 rounded-3xl bg-white border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] hover:-translate-y-1 transition-all duration-300">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#10B981] flex items-center justify-center mb-4">
                <Check className="w-5 h-5" />
              </div>
              <p className="font-display text-4xl sm:text-5xl font-extrabold text-[#10B981]">
                Sınırsız
              </p>
              <h2 className="mt-3 text-lg font-extrabold text-[#0F172A]">Masa &amp; Ürün</h2>
              <p className="mt-1.5 text-sm text-[#475569]">
                Yeni masa veya şube açtığınızda ek sınır ücreti yok.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. İşletmenizde Neler Değişecek? (6 Modül Sekmesi + Akıcı Geçiş) */}
      <section
        id="neler-yapabilirsiniz"
        className="bg-white border-b border-slate-200/80 py-16 lg:py-24"
      >
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-2">
                Tek Platformda Tüm Operasyon
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]"
                style={{ textWrap: 'balance' }}
              >
                İşletmenizde Neler Değişecek?
              </h2>
              <p className="mt-3 text-base sm:text-lg text-[#475569]">
                Masadan QR siparişe, garson el terminalinden kurye yönetimine kadar tüm ekip
                ekranları tek platformda.
              </p>
            </div>

            {/* 6 Interactive Tabs */}
            <div
              role="tablist"
              aria-label="ChefOS temel modülleri"
              className="inline-flex flex-wrap p-1.5 bg-[#F8FAFC] border border-slate-200/80 rounded-2xl self-start gap-1"
            >
              {(
                [
                  { id: 'qr', label: 'QR Menü' },
                  { id: 'kasa', label: 'Hızlı Kasa' },
                  { id: 'mutfak', label: 'Mutfak Ekranı' },
                  { id: 'garson', label: 'Garson El Terminali' },
                  { id: 'kurye', label: 'Kurye & Paket Servis' },
                  { id: 'ciro', label: 'Cepten Ciro Takibi' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2.5 text-sm font-bold rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#0F172A] text-white shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Spacious Showcase Card with smooth fade-slide transition */}
          <div
            key={activeTab}
            className="animate-fade-slide bg-[#F8FAFC] rounded-3xl border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
          >
            {activeTab === 'qr' && (
              <>
                <div className="lg:col-span-5 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-2xl font-extrabold text-[#0F172A]">
                    Masadan Saniyeler İçinde QR Sipariş
                  </h3>
                  <p className="text-base text-[#475569] leading-relaxed">
                    Misafiriniz uygulama indirmeden kamerasını okutur, görselli menünüzden
                    seçimini yapar ve siparişi doğrudan masaya işler.
                  </p>
                  <ul className="space-y-2.5 text-sm font-semibold text-[#0F172A] pt-2">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981]" />
                      <span>Anlık fiyat ve stok kapatma</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981]" />
                      <span>Garson çağırma &amp; hesap isteme</span>
                    </li>
                  </ul>
                </div>

                <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm">
                  <div className="space-y-5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <div>
                        <p className="text-xs font-bold text-[#EA580C]">
                          QR DİJİTAL MENÜ · MASA 08
                        </p>
                        <h4 className="text-lg font-extrabold text-[#0F172A] mt-0.5">
                          Moda Kahve &amp; Bistro
                        </h4>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-emerald-50 text-xs font-bold text-[#10B981]">
                        Aktif Menü
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/70">
                        <div>
                          <p className="font-bold text-[#0F172A]">Iced Spanish Latte</p>
                          <p className="text-xs text-[#475569]">Yulaf sütü seçeneği ile</p>
                        </div>
                        <p className="font-mono font-bold text-[#0F172A]">₺165</p>
                      </div>
                      <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/70">
                        <div>
                          <p className="font-bold text-[#0F172A]">San Sebastian Cheesecake</p>
                          <p className="text-xs text-[#475569]">Belçika çikolata soslu</p>
                        </div>
                        <p className="font-mono font-bold text-[#0F172A]">₺240</p>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#475569]">Sepet Toplamı</p>
                        <p className="font-mono text-2xl font-extrabold text-[#0F172A]">₺405</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setQrOrdered((p) => !p)}
                        className={`px-6 py-3 text-sm font-bold rounded-xl transition-colors cursor-pointer ${
                          qrOrdered
                            ? 'bg-[#10B981] text-white'
                            : 'bg-[#EA580C] hover:bg-[#C2410C] text-white'
                        }`}
                      >
                        {qrOrdered ? 'Sipariş Mutfağa İletildi ✓' : 'Masaya Sipariş Ver'}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'kasa' && (
              <>
                <div className="lg:col-span-5 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-2xl font-extrabold text-[#0F172A]">
                    Tek Dokunuşla Hızlı Kasa &amp; Parçalı Hesap
                  </h3>
                  <p className="text-base text-[#475569] leading-relaxed">
                    Kalabalık masalarda Alman usulü hesap bölme, nakit-kart karışık tahsilat ve
                    tezgah önü gel-al satışlar saniyeler sürer.
                  </p>
                  <ul className="space-y-2.5 text-sm font-semibold text-[#0F172A] pt-2">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981]" />
                      <span>Kısmi ödeme ve masa birleştirme</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981]" />
                      <span>İnternet kesintisinde offline tahsilat</span>
                    </li>
                  </ul>
                </div>

                <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm">
                  <div className="space-y-5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <div>
                        <p className="text-xs font-bold text-[#475569]">BAHÇE 04 · ADİSYON</p>
                        <p className="text-lg font-extrabold text-[#0F172A]">4 Kişilik Masa</p>
                      </div>
                      <p className="font-mono text-2xl sm:text-3xl font-extrabold text-[#0F172A] tabular-nums">
                        ₺1.420
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3.5">
                      <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/70">
                        <p className="text-xs font-medium text-[#475569]">Kredi Kartı</p>
                        <p className="font-mono text-xl font-bold text-[#0F172A] mt-1">₺920</p>
                      </div>
                      <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/70">
                        <p className="text-xs font-medium text-[#475569]">Nakit / Yemek Kartı</p>
                        <p className="font-mono text-xl font-bold text-[#0F172A] mt-1">₺500</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <span className="text-sm font-bold text-[#10B981]">
                        {splitPaid
                          ? '✓ Parçalı ödeme alındı, masa kapatıldı'
                          : '✓ Alman usulü kişi başı: ₺355'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSplitPaid((p) => !p)}
                        className={`px-6 py-3 text-sm font-bold rounded-xl transition-colors cursor-pointer ${
                          splitPaid
                            ? 'bg-slate-200 text-[#0F172A]'
                            : 'bg-[#10B981] hover:bg-emerald-600 text-white'
                        }`}
                      >
                        {splitPaid ? 'Adisyonu Yeniden Aç' : 'Hesabı Kapat'}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'mutfak' && (
              <>
                <div className="lg:col-span-5 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                    <Clock className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-2xl font-extrabold text-[#0F172A]">
                    Kağıt Fişsiz, Hatasız Mutfak Ekranı (KDS)
                  </h3>
                  <p className="text-base text-[#475569] leading-relaxed">
                    Sipariş notları ve alerjen uyarıları doğrudan mutfak tabletine düşer. Yemek
                    hazır olduğunda garsona anlık bildirim gider.
                  </p>
                  <ul className="space-y-2.5 text-sm font-semibold text-[#0F172A] pt-2">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981]" />
                      <span>Hazırlanma süresi renk uyarıları</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981]" />
                      <span>Bar ve sıcak mutfak ayrı ekran desteği</span>
                    </li>
                  </ul>
                </div>

                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-sm flex flex-col justify-between gap-5">
                    <div>
                      <div className="flex items-center justify-between text-sm font-bold">
                        <span className="text-[#0F172A]">Teras 01</span>
                        <span className="font-mono text-[#EA580C]">04:12 dk</span>
                      </div>
                      <ul className="mt-4 space-y-2 text-base font-bold text-[#0F172A]">
                        <li>2× Trüflü Smash Burger</li>
                        <li className="text-xs font-semibold text-[#EA580C]">
                          Not: Az pişmiş, soğan yok
                        </li>
                        <li>2× Ev Yapımı Limonata</li>
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => setKdsDone((p) => !p)}
                      className={`w-full py-3 px-4 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                        kdsDone
                          ? 'bg-[#10B981] text-white'
                          : 'bg-[#EA580C] hover:bg-[#C2410C] text-white'
                      }`}
                    >
                      {kdsDone ? 'Hazır · Garsona İletildi ✓' : 'Hazırlandı İşaretle'}
                    </button>
                  </div>

                  <div className="p-6 rounded-3xl bg-white border border-slate-200/80 flex flex-col justify-between gap-5">
                    <div>
                      <div className="flex items-center justify-between text-sm font-bold">
                        <span className="text-[#0F172A]">Masa 03</span>
                        <span className="font-mono text-[#10B981]">Servis Edildi</span>
                      </div>
                      <ul className="mt-4 space-y-2 text-base font-semibold text-[#475569]">
                        <li>1× Margherita Pizza</li>
                        <li>2× Cortado</li>
                      </ul>
                    </div>
                    <span className="text-xs font-bold text-[#10B981]">
                      ✓ 6 dk içinde tamamlandı
                    </span>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'garson' && (
              <>
                <div className="lg:col-span-5 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-2xl font-extrabold text-[#0F172A]">
                    Garson El Terminali (Kendi Telefonunuzla)
                  </h3>
                  <p className="text-base text-[#475569] leading-relaxed">
                    Özel el terminali satın almadan garsonlarınız mevcut cep telefonlarından masa
                    başında sipariş açsın, not eklesin ve masaları taşısın.
                  </p>
                  <ul className="space-y-2.5 text-sm font-semibold text-[#0F172A] pt-2">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981]" />
                      <span>Kişiselleştirilmiş opsiyon &amp; porsiyon notları</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981]" />
                      <span>Sınırsız garson ve kullanıcı yetkisi</span>
                    </li>
                  </ul>
                </div>

                <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm">
                  <div className="space-y-5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <div>
                        <p className="text-xs font-bold text-[#2563EB]">GARSON MOBİL TERMİNAL</p>
                        <h4 className="text-lg font-extrabold text-[#0F172A]">
                          Salon 12 · Garson: Emre K.
                        </h4>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-orange-50 text-xs font-bold text-[#EA580C]">
                        Açık Adisyon
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/70 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold text-[#0F172A]">Flat White</p>
                          <p className="text-xs text-[#475569]">₺145</p>
                        </div>
                        <span className="w-7 h-7 rounded-lg bg-[#EA580C] text-white flex items-center justify-center">
                          <Plus className="w-4 h-4" />
                        </span>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/70 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold text-[#0F172A]">Bademli Kruvasan</p>
                          <p className="text-xs text-[#475569]">₺130</p>
                        </div>
                        <span className="w-7 h-7 rounded-lg bg-[#EA580C] text-white flex items-center justify-center">
                          <Plus className="w-4 h-4" />
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <span className="text-sm font-bold text-[#475569]">
                        Not: Kahveler yemekten hemen önce
                      </span>
                      <button
                        type="button"
                        onClick={() => setWaiterSent((p) => !p)}
                        className={`px-6 py-3 text-sm font-bold rounded-xl transition-colors cursor-pointer ${
                          waiterSent
                            ? 'bg-[#10B981] text-white'
                            : 'bg-[#0F172A] hover:bg-slate-800 text-white'
                        }`}
                      >
                        {waiterSent ? 'Mutfağa ve Bara İletildi ✓' : 'Siparişi Onayla (₺275)'}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'kurye' && (
              <>
                <div className="lg:col-span-5 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                    <Bike className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-2xl font-extrabold text-[#0F172A]">
                    Kurye &amp; Tüm Paket Siparişler Tek Ekranda
                  </h3>
                  <p className="text-base text-[#475569] leading-relaxed">
                    Yemeksepeti, GetirYemek, Trendyol Go ve Migros Yemek siparişleri otomatik
                    onaylanıp mutfağa düşer; kuryelerinizi tek tıkla atayıp nakit/POS takibini
                    yaparsınız.
                  </p>
                  <ul className="space-y-2.5 text-sm font-semibold text-[#0F172A] pt-2">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981]" />
                      <span>Kurye bazlı gün sonu hesap mutabakatı</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981]" />
                      <span>Çoklu tablet karmaşasına son</span>
                    </li>
                  </ul>
                </div>

                <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <div>
                        <p className="text-xs font-bold text-[#EA580C]">
                          ONLINE PAKET SERVİS EKRANI
                        </p>
                        <h4 className="text-lg font-extrabold text-[#0F172A]">
                          Sipariş #4892 · Trendyol Go
                        </h4>
                      </div>
                      <span className="font-mono text-xl font-extrabold text-[#0F172A]">₺580</span>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/70 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">
                          Caferağa Mah. Moda Cad. No:42
                        </p>
                        <p className="text-xs text-[#475569] mt-0.5">
                          2× Smash Burger Menü · Online Ödeme Alındı
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-emerald-50 text-xs font-bold text-[#10B981] shrink-0">
                        {courierDispatched ? 'Yolda (8 dk)' : 'Paketlendi'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <span className="text-xs font-bold text-[#475569]">
                        Atanan Kurye: <strong className="text-[#0F172A]">Mert Yılmaz</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setCourierDispatched((p) => !p)}
                        className={`px-6 py-3 text-sm font-bold rounded-xl transition-colors cursor-pointer ${
                          courierDispatched
                            ? 'bg-[#10B981] text-white'
                            : 'bg-[#EA580C] hover:bg-[#C2410C] text-white'
                        }`}
                      >
                        {courierDispatched ? 'Kurye Yola Çıktı ✓' : 'Kuryeye Ata ve Gönder'}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'ciro' && (
              <>
                <div className="lg:col-span-5 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#10B981] flex items-center justify-center">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-2xl font-extrabold text-[#0F172A]">
                    Dükkanda Olmasanız Bile Cepten Ciro Takibi
                  </h3>
                  <p className="text-base text-[#475569] leading-relaxed">
                    Açık masaları, günlük ciroyu, en çok satan ürünleri, iptal/ikram kayıtlarını ve
                    kritik stokları telefonunuzdan anlık izleyin.
                  </p>
                  <ul className="space-y-2.5 text-sm font-semibold text-[#0F172A] pt-2">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981]" />
                      <span>Anlık Z raporu ve personel performansı</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#10B981]" />
                      <span>Reçete bazlı otomatik stok düşümü</span>
                    </li>
                  </ul>
                </div>

                <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm">
                  <div className="space-y-5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <div>
                        <p className="text-xs font-bold text-[#475569]">ANLIK YÖNETİCİ ÖZETİ</p>
                        <p className="font-mono text-3xl font-extrabold text-[#0F172A] mt-1 tabular-nums">
                          ₺24.850
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-xs font-bold text-[#10B981]">
                        <TrendingUp className="w-4 h-4" />
                        <span>Düne göre +%18</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/70">
                        <p className="text-xs text-[#475569]">Açık Masa</p>
                        <p className="font-mono text-xl font-bold text-[#0F172A] mt-1">14</p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/70">
                        <p className="text-xs text-[#475569]">Kapanan Adisyon</p>
                        <p className="font-mono text-xl font-bold text-[#0F172A] mt-1">92</p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/70">
                        <p className="text-xs text-[#475569]">İptal / İade</p>
                        <p className="font-mono text-xl font-bold text-[#10B981] mt-1">0 ₺</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 text-sm">
                      <span className="font-bold text-[#0F172A]">
                        En Çok Satan: Iced Latte (64 Adet)
                      </span>
                      <span className="font-bold text-[#10B981]">✓ Stoklar Güncel</span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
