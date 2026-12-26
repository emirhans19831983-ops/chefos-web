import { ArrowRight, Check, ClipboardEdit, Coffee, Rocket, X } from 'lucide-react';

export function ComparisonAndStepsSection() {
  const traditionalCons = [
    'Yüksek donanım, kasa bilgisayarı ve lisans maliyetleri',
    'Masa sayısı veya şube arttıkça ek ücretler',
    'Sadece dükkandaki ana kasadan erişim',
    'Karmaşık, ücretli ve yavaş teknik servis süreçleri',
  ];

  const chefosPros = [
    '0 ₺ ekstra donanım masrafı (mevcut tablet, telefon veya PC)',
    'Tüm paketlerde sınırsız masa ve şube özgürlüğü',
    'İnternet kesilse bile kesintisiz (Offline) çalışma güvencesi',
    'Cepten canlı ciro takibi ve 7/24 ücretsiz destek',
  ];

  const steps = [
    {
      num: '01',
      title: 'Formu Doldurun',
      desc: 'Kredi kartı gerekmeden 15 günlük ücretsiz deneme hesabınız açılsın.',
      icon: ClipboardEdit,
      iconBg: 'bg-[#EFF6FF] text-[#2563EB]',
    },
    {
      num: '02',
      title: 'Menünüzü Bize İletin',
      desc: 'Uzman ekibimiz tüm ürün ve fiyatlarınızı 30 dakikada sisteme tanımlasın.',
      icon: Coffee,
      iconBg: 'bg-[#FFF7ED] text-[#EA580C]',
    },
    {
      num: '03',
      title: 'Sipariş Almaya Başlayın',
      desc: 'Mevcut tablet, telefon veya bilgisayarınızdan anında satışa başlayın.',
      icon: Rocket,
      iconBg: 'bg-emerald-50 text-[#10B981]',
    },
  ];

  return (
    <>
      {/* 2. Geleneksel Kasa Sistemleri vs. ChefOS Kıyaslama Tablosu */}
      <section className="bg-white border-b border-slate-200/80 py-16 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2
              className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]"
              style={{ textWrap: 'balance' }}
            >
              Geleneksel Kasa Sistemleri vs. ChefOS
            </h2>
            <p className="mt-3 text-base text-[#475569]">
              Eski nesil maliyetli cihazlar yerine modern bulut POS hızına geçin.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-stretch">
            {/* Geleneksel POS */}
            <article className="rounded-3xl bg-[#F8FAFC] border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.04)] p-8">
              <div className="pb-5 border-b border-slate-200/80">
                <p className="text-xs font-mono font-semibold text-[#475569]">ESKİ YÖNTEM</p>
                <h3 className="mt-1 font-display text-2xl font-extrabold text-[#475569]">
                  Geleneksel POS Sistemleri
                </h3>
              </div>

              <ul className="mt-6 space-y-4">
                {traditionalCons.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0 mt-0.5">
                      <X className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-sm sm:text-base text-[#475569]">{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            {/* ChefOS Yeni Nesil Bulut POS */}
            <article className="rounded-3xl bg-white border-2 border-[#10B981] shadow-[0_20px_50px_rgba(15,23,42,0.06)] hover:-translate-y-1 transition-all duration-300 p-8">
              <div className="pb-5 border-b border-slate-200/80 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-mono font-bold text-[#10B981]">ÖNERİLEN ALTYAPI</p>
                  <h3 className="mt-1 font-display text-2xl font-extrabold text-[#0F172A]">
                    ChefOS Yeni Nesil Bulut POS
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-xs font-bold text-[#10B981] shrink-0">
                  %100 Bulut &amp; Offline
                </span>
              </div>

              <ul className="mt-6 space-y-4">
                {chefosPros.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-emerald-50 text-[#10B981] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-sm sm:text-base font-bold text-[#0F172A]">{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* 1. 3 Adımda Hemen Başlayın Süreç Şeridi */}
      <section className="bg-[#FFF7ED]/45 border-b border-slate-200/80 py-14 lg:py-16">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
              30 Dakikada Hazır Kurulum
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
              3 Adımda Hemen Başlayın
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="relative bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] hover:-translate-y-1 transition-all duration-300 p-8 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <span
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center ${step.iconBg}`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="font-mono text-2xl font-extrabold text-slate-200">
                        {step.num}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                      Adım {index + 1}: {step.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#475569] leading-relaxed">{step.desc}</p>
                  </div>

                  {index < steps.length - 1 && (
                    <div
                      aria-hidden="true"
                      className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-slate-200/80 items-center justify-center text-[#EA580C] shadow-sm"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
