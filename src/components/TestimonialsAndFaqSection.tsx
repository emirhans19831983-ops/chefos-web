import { useState } from 'react';
import { ChevronDown, Check, TrendingUp } from 'lucide-react';
import heroPosPhoto from '../assets/images/hero_chefos_pos_1798276818264.jpg';
import qrTablePhoto from '../assets/images/bento_qr_table_1798276818453.jpg';
import kitchenKdsPhoto from '../assets/images/bento_kitchen_kds_1798276818361.jpg';
import courierPhoto from '../assets/images/bento_courier_delivery_1798276821658.jpg';

export function TestimonialsAndFaqSection() {
  const sectors = [
    {
      title: 'Kafe & 3. Nesil Kahve Dükkanları',
      desc: 'Barista reçeteleri, gel-al hızlı tezgah satışı ve masadan QR sipariş tek panelde.',
      photo: qrTablePhoto,
      alt: 'Modern kafede QR menü taratan misafirler ve sıcak kahve sunumu',
      badge: '✓ Masa 12 Siparişi Mutfağa İletildi • 2 sn',
      badgeIcon: 'check' as const,
    },
    {
      title: 'Restoran & Bistro İşletmeleri',
      desc: 'Salon, bahçe, teras masa planları ve kağıt fişsiz mutfak KDS ekranı ile sıfır hata.',
      photo: kitchenKdsPhoto,
      alt: 'Restoran mutfağında şef ve dijital mutfak ekranı yönetimi',
      badge: '📈 Günlük Ciro +%28 Artış',
      badgeIcon: 'trend' as const,
    },
    {
      title: 'Pastane, Fırın & Paket Servis',
      desc: 'Tezgah önü hızlı tahsilat ve Yemeksepeti/Getir/Trendyol siparişlerinin tek kasada birleşimi.',
      photo: courierPhoto,
      alt: 'Pastane ve paket servis tezgahında hazır siparişler ve POS ekranı',
      badge: '✓ Tüm Sipariş Kanalları Tek Kasada',
      badgeIcon: 'check' as const,
    },
  ];

  const testimonials = [
    {
      name: 'Kaan Aksoy',
      role: 'Moda 3. Nesil Kahve Evi',
      outcome: 'Servis hızında %35 artış',
      photo: heroPosPhoto,
      alt: 'Modern kafede bar ve iPad kasa noktası',
      quote:
        'Hafta sonu bahçemiz dolduğunda siparişler tek ekranda aktı; kahve reçetelerimizi gramajına kadar takip etmeye başladık.',
    },
    {
      name: 'Deniz Karahan',
      role: 'Beşiktaş Ocakbaşı & Bistro',
      outcome: 'Aylık ₺38.000 stok tasarrufu',
      photo: kitchenKdsPhoto,
      alt: 'Bistro mutfağında hızlı sipariş hazırlığı',
      quote:
        'Unutulan ikramlar ve yanlış mutfak fişleri ilk hafta bitti. İptal denetimiyle maliyetimizi kontrol altına aldık.',
    },
    {
      name: 'Selin Yavuz',
      role: 'Kadıköy Kruvasan & Pastane',
      outcome: 'Tezgah + 45 masa tek ekranda',
      photo: qrTablePhoto,
      alt: 'Pastane masasında kahve, kruvasan ve QR menü',
      quote:
        'Tezgah önü gel-al satışlarıyla bahçe masalarını birleştirdik. İnternetin kesildiği akşam bile kesintisiz çalıştı.',
    },
  ];

  const faqs = [
    {
      id: 'faq-1',
      question: 'Özel bir POS cihazı satın almam zorunlu mu?',
      answer:
        'Hayır. Mevcut bilgisayar, iPad, Android tablet veya telefonunuzdan ek cihaz almadan hemen kullanabilirsiniz.',
    },
    {
      id: 'faq-2',
      question: 'İnternet bağlantım kesilirse sipariş alabilir miyim?',
      answer:
        'Evet. Çevrimdışı çalışma güvencesiyle internetiniz kopsa bile masa açıp hesap kapatmaya devam edersiniz.',
    },
    {
      id: 'faq-3',
      question: 'Masa veya ürün sayısında bir sınır var mı?',
      answer:
        'Hayır. Tüm paketlerde Sınırsız Masa, sınırsız ürün ve sınırsız kategori standarttır.',
    },
    {
      id: 'faq-4',
      question: 'Kurulum ne kadar sürer, taahhüt var mı?',
      answer:
        'Menünüzü 30 dakikada sisteme biz yüklüyoruz. 15 günlük deneme sonunda hiçbir taahhüt yoktur.',
    },
  ];

  const [openId, setOpenId] = useState<string>('faq-1');

  return (
    <>
      {/* 4. Sektörlere Özel Fotoğraflı Çözüm Kartları + Yüzen Bilgi Rozetleri */}
      <section className="bg-white border-b border-slate-200/80 py-16 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-2">
              Her İşletme Tipine Uygun
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]"
              style={{ textWrap: 'balance' }}
            >
              Kafe, Restoran ve Pastaneler İçin Özel Tasarlandı
            </h2>
            <p className="mt-3 text-base text-[#475569]">
              İster 8 masalı butik bir kahve dükkanı ister çok şubeli bir restoran grubu yönetin.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
            {sectors.map((sector) => (
              <article
                key={sector.title}
                className="rounded-3xl bg-[#F8FAFC] border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] hover:-translate-y-1 transition-all duration-300 overflow-hidden p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl">
                    <img
                      src={sector.photo}
                      alt={sector.alt}
                      className="w-full h-full object-cover rounded-2xl"
                      loading="lazy"
                    />
                    {/* Floating White Badge */}
                    <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-sm border border-slate-200/80 rounded-xl px-3.5 py-2 shadow-md flex items-center gap-2">
                      {sector.badgeIcon === 'check' ? (
                        <Check className="w-4 h-4 text-[#10B981] shrink-0" />
                      ) : (
                        <TrendingUp className="w-4 h-4 text-[#EA580C] shrink-0" />
                      )}
                      <span className="text-xs font-bold text-[#0F172A] truncate">
                        {sector.badge.replace(/^✓ |^📈 /, '')}
                      </span>
                    </div>
                  </div>

                  <div className="px-2 pt-5 pb-2">
                    <h3 className="font-display text-xl font-extrabold text-[#0F172A]">
                      {sector.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#475569] leading-relaxed">{sector.desc}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Gerçek Fotoğraflı Müşteri Deneyimleri */}
      <section className="bg-[#F8FAFC] border-b border-slate-200/80 py-16 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C] mb-2">
              Müşteri Hikayeleri
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
              İşletme Sahipleri Ne Diyor?
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
            {testimonials.map((t) => (
              <article
                key={t.name}
                className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl mb-5">
                    <img
                      src={t.photo}
                      alt={t.alt}
                      className="w-full h-full object-cover rounded-2xl"
                      loading="lazy"
                    />
                    <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm border border-slate-200/80 rounded-xl px-3 py-1.5 shadow-sm">
                      <p className="font-mono text-xs font-bold text-[#10B981]">✓ {t.outcome}</p>
                    </div>
                  </div>

                  <blockquote className="text-sm sm:text-base text-[#475569] leading-relaxed">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <p className="text-sm font-extrabold text-[#0F172A]">{t.name}</p>
                  <p className="text-xs font-medium text-[#475569] mt-0.5">{t.role}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. S.S.S. Akordeon */}
      <section id="sss" className="bg-white border-b border-slate-200/80 py-16 lg:py-20">
        <div className="max-w-[860px] mx-auto px-5 sm:px-8">
          <div className="text-center mb-10">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]">
              Sıkça Sorulan Sorular
            </h2>
          </div>

          <div className="divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
            {faqs.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? '' : item.id)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-base sm:text-lg font-bold text-[#0F172A]">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#475569] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#EA580C]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-5 text-sm sm:text-base text-[#475569] leading-relaxed pr-8 animate-fade-slide">
                      {item.answer}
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
