import { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';

type LegalDocKey = 'kvkk' | 'gizlilik' | 'kullanim';

interface LegalDocContent {
  title: string;
  updatedAt: string;
  paragraphs: string[];
}

const LEGAL_DOCS: Record<LegalDocKey, LegalDocContent> = {
  kvkk: {
    title: 'KVKK Aydınlatma Metni',
    updatedAt: 'Pek-Mak Yazılım Teknolojileri · Veri Sorumlusu',
    paragraphs: [
      '6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) uyarınca, ChefOS restoran ve kafe otomasyon platformuna ait web sitemiz ve demo talep formlarımız aracılığıyla paylaştığınız işletme adı, yetkili adı soyadı, telefon numarası ve şehir/ilçe bilgileriniz; veri sorumlusu sıfatıyla Pek-Mak Yazılım Teknolojileri tarafından işlenmektedir.',
      'Kişisel verileriniz yalnızca 15 günlük ücretsiz deneme hesabınızın açılması, menü kurulum desteğinin sağlanması, tarafınıza ürün tanıtımı ve teknik destek sunulması amaçlarıyla sınırlı olarak işlenir ve üçüncü kişilerle izniniz olmaksızın paylaşılmaz.',
      'KVKK’nın 11. maddesi kapsamındaki haklarınıza (bilgi talep etme, düzeltme, silme) ilişkin tüm başvurularınızı pekmakyazilim@gmail.com e-posta adresi veya 0507 835 99 46 numaralı iletişim hattı üzerinden bize iletebilirsiniz.',
    ],
  },
  gizlilik: {
    title: 'Gizlilik Politikası',
    updatedAt: 'Pek-Mak Yazılım Teknolojileri · Veri Güvenliği Politikası',
    paragraphs: [
      'Pek-Mak Yazılım Teknolojileri olarak, ChefOS kullanıcılarının ve demo talebinde bulunan işletme sahiplerinin ticari sırlarının, satış raporlarının ve iletişim bilgilerinin gizliliğine en üst düzeyde önem veriyoruz.',
      'Bulut altyapımızda barındırılan tüm restoran adisyonları, ciro verileri, stok reçeteleri ve şube raporları endüstri standardı SSL/TLS şifreleme ile korunur ve yalnızca yetkili işletme hesabınız tarafından görüntülenir.',
      'Web sitemizde kullanıcı deneyimini iyileştirmek ve form güvenliğini sağlamak dışında üçüncü taraf reklam takip çerezleri kullanılmaz. Verileriniz hiçbir koşulda pazarlama listelerine satılmaz.',
    ],
  },
  kullanim: {
    title: 'Kullanım Koşulları',
    updatedAt: 'ChefOS SaaS Hizmet Şartları',
    paragraphs: [
      'ChefOS platformu, Pek-Mak Yazılım Teknolojileri tarafından kafe, restoran, pastane ve yeme-içme işletmelerine bulut tabanlı SaaS (Hizmet Olarak Yazılım) modeliyle sunulmaktadır.',
      '15 günlük ücretsiz deneme süresi boyunca kredi kartı bilgisi talep edilmez; deneme sonunda dilediğiniz pakete geçebilir veya hiçbir taahhüt olmaksızın kullanımı sonlandırabilirsiniz. Tüm paketlerde masa, ürün ve kategori sayısı sınırsızdır.',
      'Yazılım üzerindeki tüm arayüz tasarımları, kaynak kodları ve ChefOS marka hakları Pek-Mak Yazılım Teknolojileri’ne aittir. Kurumsal destek ve sözleşme talepleri için pekmakyazilim@gmail.com üzerinden iletişime geçebilirsiniz.',
    ],
  },
};

export function Footer() {
  const [activeDoc, setActiveDoc] = useState<LegalDocKey | null>(null);

  useEffect(() => {
    if (!activeDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveDoc(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDoc]);

  const currentDoc = activeDoc ? LEGAL_DOCS[activeDoc] : null;

  return (
    <>
      <footer className="bg-[#0F172A] text-slate-300 border-t border-slate-800 pt-12 pb-28 md:pb-12">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <p className="text-sm sm:text-base font-extrabold text-white">
                ChefOS — Yeni Nesil Restoran &amp; Kafe Otomasyon Sistemi | Bir Pek-Mak Yazılım
                Teknolojileri Markasıdır.
              </p>
              <p className="mt-1.5 text-sm text-slate-400">
                İletişim: pekmakyazilim@gmail.com | Tel: 0507 835 99 46 | İstanbul.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-400 shrink-0">
              <a href="#neler-yapabilirsiniz" className="hover:text-white transition-colors">
                Neler Yapabilirsiniz?
              </a>
              <a href="#paketler" className="hover:text-white transition-colors">
                Paketler
              </a>
              <a href="#sss" className="hover:text-white transition-colors">
                S.S.S.
              </a>
              <a
                href="/chefos-index.html"
                download="index.html"
                className="text-[#EA580C] hover:text-orange-400 font-bold transition-colors"
              >
                Tek Dosya index.html İndir
              </a>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} Pek-Mak Yazılım Teknolojileri. Tüm hakları saklıdır.</p>
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => setActiveDoc('kvkk')}
                className="hover:text-white underline-offset-4 hover:underline transition-colors cursor-pointer"
              >
                KVKK Aydınlatma Metni
              </button>
              <button
                type="button"
                onClick={() => setActiveDoc('gizlilik')}
                className="hover:text-white underline-offset-4 hover:underline transition-colors cursor-pointer"
              >
                Gizlilik Politikası
              </button>
              <button
                type="button"
                onClick={() => setActiveDoc('kullanim')}
                className="hover:text-white underline-offset-4 hover:underline transition-colors cursor-pointer"
              >
                Kullanım Koşulları
              </button>
            </div>
          </div>
        </div>
      </footer>

      {currentDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          onClick={() => setActiveDoc(null)}
          className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-slide bg-white rounded-3xl border border-slate-200/80 shadow-2xl max-w-2xl w-full overflow-hidden"
          >
            <div className="px-6 py-5 border-b border-slate-200/80 flex items-center justify-between gap-4 bg-[#F8FAFC]">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-emerald-50 text-[#10B981] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <div>
                  <h2
                    id="legal-modal-title"
                    className="font-display text-lg font-extrabold text-[#0F172A]"
                  >
                    {currentDoc.title}
                  </h2>
                  <p className="text-xs text-[#475569]">{currentDoc.updatedAt}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                aria-label="Yasal metni kapat"
                className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0F172A] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 pt-4 flex flex-wrap gap-2 border-b border-slate-100 pb-3">
              {(
                [
                  { key: 'kvkk', label: 'KVKK Aydınlatma Metni' },
                  { key: 'gizlilik', label: 'Gizlilik Politikası' },
                  { key: 'kullanim', label: 'Kullanım Koşulları' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveDoc(tab.key)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                    activeDoc === tab.key
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="px-6 py-6 space-y-4 max-h-[60vh] overflow-y-auto text-sm text-[#475569] leading-relaxed">
              {currentDoc.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <div className="px-6 py-4 bg-[#F8FAFC] border-t border-slate-200/80 flex items-center justify-between gap-4">
              <p className="text-xs text-[#475569]">
                Pek-Mak Yazılım Teknolojileri · pekmakyazilim@gmail.com
              </p>
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                className="px-5 py-2 text-xs font-bold text-white bg-[#0F172A] hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Anladım, Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
