import { FormEvent, useEffect, useState } from 'react';
import { Check, Send } from 'lucide-react';
import { submitChefosLead } from '../config/webhook';

interface DemoRequestFormProps {
  prefillPackage?: string;
}

export function DemoRequestForm({ prefillPackage }: DemoRequestFormProps) {
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [businessType, setBusinessType] = useState('Kafe / Kahve Dükkanı');
  const [selectedPackage, setSelectedPackage] = useState('ChefOS Pro');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (prefillPackage) {
      setSelectedPackage(prefillPackage);
      setSubmitted(false);
    }
  }, [prefillPackage]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const cleanPhone = phone.replace(/\D/g, '');
    if (businessName.trim().length < 2 || contactName.trim().length < 2) {
      setErrorMsg('Lütfen işletme adını ve ad-soyad bilgisini girin.');
      return;
    }
    if (cleanPhone.length < 10) {
      setErrorMsg('Lütfen geçerli bir telefon numarası girin (örn. 05XX XXX XX XX).');
      return;
    }
    if (city.trim().length < 2) {
      setErrorMsg('Lütfen şehir / ilçe bilgisini girin.');
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);

    await submitChefosLead({
      isletmeAdi: businessName.trim(),
      yetkiliAdi: contactName.trim(),
      telefon: phone.trim(),
      sehir: city.trim(),
      isletmeTuru: businessType,
      secilenPaket: selectedPackage,
      kaynak: 'demo-talep-formu',
      tarih: new Date().toISOString(),
    });

    setIsSubmitting(false);
    setSubmitted(true);
  };

  return (
    <section
      id="demo-talep"
      className="bg-gradient-to-b from-[#F8FAFC] to-[#FFF7ED]/35 py-16 lg:py-24"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Copy */}
          <div className="lg:col-span-5">
            <p className="text-sm font-bold text-[#EA580C] mb-2">15 Gün Ücretsiz Deneme</p>
            <h2
              className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A]"
              style={{ textWrap: 'balance' }}
            >
              30 Dakikada Kullanmaya Başlayın
            </h2>
            <p className="mt-4 text-base text-[#475569] leading-relaxed">
              Bilgilerinizi bırakın; menünüzü biz yükleyelim, ekibinizle hemen canlı demoyu
              inceleyin. Kredi kartı gerekmez.
            </p>

            <div className="mt-8 p-8 rounded-3xl bg-white border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#475569]">
                  Doğrudan Destek &amp; Kurulum Hattı
                </p>
                <p className="mt-1 font-mono text-lg font-extrabold text-[#0F172A]">
                  0507 835 99 46
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-[#475569]">E-Posta</p>
                <p className="mt-1 font-mono text-sm font-bold text-[#0F172A]">
                  pekmakyazilim@gmail.com
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100 text-xs font-bold text-[#10B981]">
                ✓ Sınırsız Masa Kapasitesi · ✓ 30 Dk Kurulum · ✓ 7/24 Destek
              </div>
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.06)] p-8 sm:p-10">
              {submitted ? (
                <div
                  role="status"
                  className="py-6 px-5 sm:px-6 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-5 animate-fade-slide"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#10B981] text-white flex items-center justify-center">
                    <Check className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-extrabold text-[#0F172A]">Talebiniz Alındı!</h3>
                    <p className="mt-2 text-base text-[#475569] leading-relaxed">
                      Talebiniz alındı, 15 günlük ücretsiz kurulumunuz için uzman ekibimiz en kısa
                      sürede sizi arayacaktır.
                    </p>
                    <p className="mt-3 text-sm text-[#0F172A]">
                      Seçilen İşletme: <strong>{businessName}</strong> · Paket:{' '}
                      <strong>{selectedPackage}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="px-5 py-2.5 text-sm font-bold text-[#0F172A] bg-white border border-slate-200/80 hover:bg-[#F8FAFC] rounded-xl cursor-pointer"
                  >
                    Yeni Talep Oluştur
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  {errorMsg && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm font-semibold text-red-800"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="form-business"
                        className="block text-sm font-bold text-[#0F172A] mb-1.5"
                      >
                        İşletme Adı *
                      </label>
                      <input
                        id="form-business"
                        type="text"
                        required
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Örn. Moda Kahve Evi"
                        className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#EA580C]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="form-contact"
                        className="block text-sm font-bold text-[#0F172A] mb-1.5"
                      >
                        Yetkili Adı Soyadı *
                      </label>
                      <input
                        id="form-contact"
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Örn. Kaan Aksoy"
                        className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#EA580C]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="form-phone"
                        className="block text-sm font-bold text-[#0F172A] mb-1.5"
                      >
                        Telefon Numarası *
                      </label>
                      <input
                        id="form-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="05XX XXX XX XX"
                        className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#EA580C]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="form-city"
                        className="block text-sm font-bold text-[#0F172A] mb-1.5"
                      >
                        Şehir / İlçe *
                      </label>
                      <input
                        id="form-city"
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Örn. Kadıköy, İstanbul"
                        className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#EA580C]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="form-type"
                        className="block text-sm font-bold text-[#0F172A] mb-1.5"
                      >
                        İşletme Türü
                      </label>
                      <select
                        id="form-type"
                        value={businessType}
                        onChange={(e) => setBusinessType(e.target.value)}
                        className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#EA580C]"
                      >
                        <option value="Kafe / Kahve Dükkanı">Kafe / Kahve Dükkanı</option>
                        <option value="Restoran / Lokanta">Restoran / Lokanta</option>
                        <option value="Pastane / Fırın">Pastane / Fırın</option>
                        <option value="Beach / Lounge">Beach / Lounge</option>
                        <option value="Zincir İşletme">Zincir İşletme</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="form-package"
                        className="block text-sm font-bold text-[#0F172A] mb-1.5"
                      >
                        Seçilen Paket
                      </label>
                      <select
                        id="form-package"
                        value={selectedPackage}
                        onChange={(e) => setSelectedPackage(e.target.value)}
                        className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#EA580C]"
                      >
                        <option value="ChefOS Başlangıç">ChefOS Başlangıç</option>
                        <option value="ChefOS Pro">ChefOS Pro</option>
                        <option value="ChefOS Zincir / Kurumsal">
                          ChefOS Zincir / Kurumsal
                        </option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-4 px-6 text-base font-bold text-white bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-70 rounded-2xl shadow-sm transition-colors duration-150 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {isSubmitting ? 'Gönderiliyor...' : '15 Gün Ücretsiz Demo Talep Et'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
