/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Printer,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatTL } from '../utils/formatters';

type BillingCycle = 'monthly' | 'yearly';
type PackageId = 'starter' | 'pro' | 'enterprise';

interface PackagePlan {
  id: PackageId;
  name: string;
  subtitle: string;
  monthlyPrice: number; // KDV hariç liste fiyatı
  includedTerminals: number;
  badge?: string;
  features: string[];
}

const PACKAGES: PackagePlan[] = [
  {
    id: 'starter',
    name: 'Başlangıç Paketi',
    subtitle: 'Kafe & Butik İşletmeler',
    monthlyPrice: 1490,
    includedTerminals: 15,
    features: [
      'Salon & Masa Yönetimi',
      'Kasa & Çoklu Ödeme (Nakit/POS/Multinet)',
      'Gün Sonu Z Raporu',
      'Sınırsız Kullanıcı',
    ],
  },
  {
    id: 'pro',
    name: 'Profesyonel Paket',
    subtitle: 'Restoran & Büyüyen İşletmeler',
    monthlyPrice: 2890,
    includedTerminals: 25,
    badge: 'En Çok Tercih Edilen',
    features: [
      'Başlangıç Paketindeki Her Şey',
      'Garson El Terminali (Mobil)',
      'QR Menü & Masadan Sipariş',
      'Mutfak Ekranı (KDS)',
      'Stok & Reçete Maliyeti',
      'Muhasebe Köprüsü (Logo/Zirve/Paraşüt Aktarımı)',
    ],
  },
  {
    id: 'enterprise',
    name: 'Kurumsal & Zincir Şube Paketi',
    subtitle: 'Çok Şubeli & Yüksek Hacimli Markalar',
    monthlyPrice: 4990,
    includedTerminals: 50,
    features: [
      'Profesyonel Paketteki Her Şey',
      'Çoklu Şube Yönetimi',
      'Self-Servis Kiosk Modu',
      'Müşteri Bilgi Ekranı',
      'Ön Ödemeli Müşteri Cüzdanı',
      'Yemeksepeti/Trendyol/Getir Tam Entegrasyon',
    ],
  },
];

const EXTRA_TERMINAL_MONTHLY = 90; // KDV hariç ekstra masa/terminal başı
const YEARLY_DISCOUNT_RATE = 0.2;
const VAT_RATE = 0.2;

function normalizeTurkishWhatsappPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('90') && digits.length >= 12) return digits;
  if (digits.startsWith('0') && digits.length >= 11) return `9${digits}`;
  if (digits.startsWith('5') && digits.length === 10) return `90${digits}`;
  return digits;
}

interface ChefPricingQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify: (text: string, tone?: 'ok' | 'warn' | 'info') => void;
}

export const ChefPricingQuoteModal: React.FC<ChefPricingQuoteModalProps> = ({
  isOpen,
  onClose,
  onNotify,
}) => {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('yearly');
  const [selectedPackageId, setSelectedPackageId] = useState<PackageId>('pro');
  const [businessName, setBusinessName] = useState('Lezzet Durağı Kebap');
  const [contactName, setContactName] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [terminalCount, setTerminalCount] = useState<number>(20);
  const [extraDiscountPct, setExtraDiscountPct] = useState<number>(5);
  const [setupNote, setSetupNote] = useState(
    'Yerinde kurulum, menü ve reçete tanımlama, personel eğitimi ile ilk 30 gün öncelikli destek dahildir.'
  );
  const [copied, setCopied] = useState(false);

  const quoteSectionRef = useRef<HTMLDivElement | null>(null);
  const quoteNo = useMemo(() => `TKL-2026-${Math.floor(4100 + Math.random() * 899)}`, []);
  const todayStr = useMemo(() => new Date().toLocaleDateString('tr-TR'), []);
  const validUntilStr = useMemo(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + 7);
    return dt.toLocaleDateString('tr-TR');
  }, []);

  useEffect(() => {
    const handleAfterPrint = () => {
      document.body.classList.remove('printing-quote');
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      document.body.classList.remove('printing-quote');
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const selectedPlan = useMemo(
    () => PACKAGES.find((p) => p.id === selectedPackageId) ?? PACKAGES[1],
    [selectedPackageId]
  );

  const pricing = useMemo(() => {
    const months = billingCycle === 'yearly' ? 12 : 1;
    const safeTerminals = Math.max(1, Math.min(500, Number(terminalCount) || 1));
    const safeExtraDiscount = Math.max(0, Math.min(50, Number(extraDiscountPct) || 0));

    const extraTerminals = Math.max(0, safeTerminals - selectedPlan.includedTerminals);
    const listMonthlyBase = selectedPlan.monthlyPrice;
    const listMonthlyExtra = extraTerminals * EXTRA_TERMINAL_MONTHLY;
    const listMonthlyCombined = listMonthlyBase + listMonthlyExtra;

    const periodListSubtotal = listMonthlyCombined * months;
    const yearlySavings =
      billingCycle === 'yearly' ? Math.round(periodListSubtotal * YEARLY_DISCOUNT_RATE) : 0;
    const afterYearlySubtotal = periodListSubtotal - yearlySavings;

    const extraDiscountAmount = Math.round((afterYearlySubtotal * safeExtraDiscount) / 100);
    const netTotal = Math.max(0, afterYearlySubtotal - extraDiscountAmount);
    const vatAmount = Math.round(netTotal * VAT_RATE * 100) / 100;
    const grossTotal = Math.round((netTotal + vatAmount) * 100) / 100;
    const effectiveMonthlyNet = Math.round((netTotal / months) * 100) / 100;

    return {
      months,
      safeTerminals,
      safeExtraDiscount,
      extraTerminals,
      listMonthlyBase,
      listMonthlyExtra,
      periodListSubtotal,
      yearlySavings,
      afterYearlySubtotal,
      extraDiscountAmount,
      netTotal,
      vatAmount,
      grossTotal,
      effectiveMonthlyNet,
    };
  }, [billingCycle, selectedPlan, terminalCount, extraDiscountPct]);

  const whatsappMessage = useMemo(() => {
    const company = businessName.trim() || 'Değerli İşletmemiz';
    const person = contactName.trim() ? `Sayın ${contactName.trim()},` : 'Merhaba,';
    const periodLabel = billingCycle === 'yearly' ? 'Yıllık (%20 İndirimli)' : 'Aylık';
    const featureLines = selectedPlan.features.map((f) => `✅ ${f}`).join('\n');

    return [
      `🎯 *ChefOS Restoran Otomasyonu — Özel Fiyat Teklifi*`,
      `📋 Teklif No: ${quoteNo} | Tarih: ${todayStr}`,
      ``,
      `${person}`,
      `*${company}* için hazırladığımız teklif detayları aşağıdadır:`,
      ``,
      `📦 *Seçilen Paket:* ${selectedPlan.name}`,
      `🗓️ *Ödeme Periyodu:* ${periodLabel}`,
      `🖥️ *Masa / Terminal Sayısı:* ${pricing.safeTerminals} Adet${
        pricing.extraTerminals > 0 ? ` (+${pricing.extraTerminals} ek lisans)` : ' (pakete dahil)'
      }`,
      ``,
      `*Paket Özellikleri:*`,
      featureLines,
      ``,
      `💰 *Liste Tutarı:* ${formatTL(pricing.periodListSubtotal, 0)} + KDV`,
      ...(pricing.yearlySavings > 0
        ? [`🎁 *Yıllık %20 İndirim:* -${formatTL(pricing.yearlySavings, 0)}`]
        : []),
      ...(pricing.extraDiscountAmount > 0
        ? [`🏷️ *Özel İskonto (%${pricing.safeExtraDiscount}):* -${formatTL(pricing.extraDiscountAmount, 0)}`]
        : []),
      `🧾 *Ara Toplam (KDV Hariç):* ${formatTL(pricing.netTotal, 2)}`,
      `📌 *KDV (%20):* ${formatTL(pricing.vatAmount, 2)}`,
      `✨ *KDV Dahil Genel Toplam:* *${formatTL(pricing.grossTotal, 2)}*`,
      ...(billingCycle === 'yearly'
        ? [`(Aylık net maliyet karşılığı: ${formatTL(pricing.effectiveMonthlyNet, 0)} + KDV)`]
        : []),
      ``,
      `🛠️ *Kurulum & Eğitim:* ${setupNote.trim() || 'Standart uzaktan kurulum ve eğitim dahildir.'}`,
      `⏳ *Teklif Geçerlilik:* ${validUntilStr}`,
      ``,
      `Sorularınız veya canlı kurulum planlamak için bu mesaja yanıt verebilirsiniz.`,
      `📞 ChefOS Satış Ekibi · destek@chefos.tr`,
    ].join('\n');
  }, [
    businessName,
    contactName,
    billingCycle,
    selectedPlan,
    pricing,
    quoteNo,
    todayStr,
    validUntilStr,
    setupNote,
  ]);

  const normalizedPhone = normalizeTurkishWhatsappPhone(whatsappPhone);
  const whatsappUrl = normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(whatsappMessage)}`
    : `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

  const handleSelectPackage = (pkgId: PackageId) => {
    setSelectedPackageId(pkgId);
    const chosen = PACKAGES.find((p) => p.id === pkgId);
    if (chosen) {
      onNotify(`${chosen.name} teklif formuna aktarıldı.`, 'info');
    }
    quoteSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopied(true);
      onNotify('Teklif metni panoya kopyalandı.', 'ok');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      onNotify('Metin kopyalanamadı. Lütfen tarayıcı izinlerini kontrol edin.', 'warn');
    }
  };

  const handlePrintQuote = () => {
    document.body.classList.add('printing-quote');
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => {
        document.body.classList.remove('printing-quote');
      }, 600);
    }, 80);
  };

  if (!isOpen) return null;

  return (
    <div
      className="quote-modal-backdrop fixed inset-0 z-50 bg-black/80 backdrop-blur-sm overflow-y-auto p-2 sm:p-5 flex justify-center items-start"
      role="dialog"
      aria-modal="true"
      aria-label="Paketler ve Teklif Oluştur"
    >
      <div className="quote-modal-chrome w-full max-w-[1280px] rounded-2xl bg-[#0B1120] border border-slate-700 shadow-2xl overflow-hidden my-2">
        {/* Modal Top Header (Hidden on Print) */}
        <div className="no-print px-5 py-4 bg-[#0F172A] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              Paketler &amp; Hızlı Teklif Oluşturucu
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Müşteriyle canlı paket karşılaştırın, indirimli KDV dahil PDF teklif üretin ve WhatsApp&apos;tan paylaşın.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 min-h-[40px]"
          >
            <X size={16} /> Kapat
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-8">
          {/* BÖLÜM 1: PAKET & FİYATLANDIRMA KARŞILAŞTIRMASI (Hidden on Print) */}
          <section className="no-print space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Bölüm 1: Paket &amp; Fiyatlandırma Karşılaştırması
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Aylık veya yıllık ödeme planını seçin; fiyatlar anında güncellenir.
                </p>
              </div>

              {/* Billing Cycle Segmented Toggle */}
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-700">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap min-h-[38px] ${
                    billingCycle === 'monthly'
                      ? 'bg-slate-700 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Aylık Ödeme
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap min-h-[38px] ${
                    billingCycle === 'yearly'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-emerald-300 hover:text-white'
                  }`}
                >
                  Yıllık Ödeme (%20 İndirimli)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
              {PACKAGES.map((pkg) => {
                const isSelected = selectedPackageId === pkg.id;
                const isFeatured = Boolean(pkg.badge);
                const effectiveMonthly =
                  billingCycle === 'yearly'
                    ? Math.round(pkg.monthlyPrice * (1 - YEARLY_DISCOUNT_RATE))
                    : pkg.monthlyPrice;
                const annualTotal = effectiveMonthly * 12;

                return (
                  <div
                    key={pkg.id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between gap-5 transition-colors relative ${
                      isSelected
                        ? 'bg-emerald-950/20 border-emerald-400 ring-1 ring-emerald-400/50'
                        : isFeatured
                        ? 'bg-[#111C33] border-orange-500/70'
                        : 'bg-[#0F172A] border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-base font-extrabold text-white">{pkg.name}</h4>
                          <p className="text-xs text-slate-400 mt-0.5">{pkg.subtitle}</p>
                        </div>
                        {pkg.badge && (
                          <span className="text-[10px] font-extrabold text-orange-300 bg-orange-500/15 border border-orange-500/50 px-2 py-1 rounded-md whitespace-nowrap shrink-0">
                            {pkg.badge}
                          </span>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-800/80">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-3xl font-extrabold text-white tabular-nums">
                            {formatTL(effectiveMonthly, 0)}
                          </span>
                          <span className="text-xs text-slate-400">/ ay + KDV</span>
                        </div>
                        {billingCycle === 'yearly' ? (
                          <p className="text-[11px] font-semibold text-emerald-400 mt-1 tabular-nums">
                            <span className="line-through text-slate-500 mr-1.5">
                              {formatTL(pkg.monthlyPrice, 0)}
                            </span>
                            Yıllık toplam {formatTL(annualTotal, 0)} + KDV (%20 kazanç)
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                            {pkg.includedTerminals} masa/terminal dahil · Taahhütsüz
                          </p>
                        )}
                      </div>

                      <ul className="space-y-2.5 text-xs text-slate-200">
                        {pkg.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <Check
                              size={15}
                              className="text-emerald-400 shrink-0 mt-0.5"
                              strokeWidth={2.6}
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectPackage(pkg.id)}
                      className={`w-full py-3 px-4 rounded-xl text-xs font-extrabold transition-colors min-h-[46px] flex items-center justify-center gap-2 ${
                        isSelected
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : isFeatured
                          ? 'bg-orange-500 hover:bg-orange-400 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <CheckCircle2 size={15} /> Seçildi (Teklifte Aktif)
                        </>
                      ) : (
                        'Bu Paketi Seç'
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* BÖLÜM 2: HIZLI TEKLİF OLUŞTUR & WHATSAPP'A GÖNDER */}
          <section ref={quoteSectionRef} className="space-y-4 pt-2 border-t border-slate-800">
            <div className="no-print">
              <h3 className="text-base font-extrabold text-white">
                Bölüm 2: Hızlı Teklif Oluştur &amp; WhatsApp&apos;a Gönder
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Bilgileri girdikçe sağdaki resmi teklif önizlemesi ve WhatsApp mesajı canlı güncellenir.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] gap-6 items-start">
              {/* LEFT: QUOTE FORM (Hidden on Print) */}
              <div className="no-print rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      İşletme Adı
                    </label>
                    <input
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Örn: Lezzet Durağı Kebap"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      Yetkili Kişi Adı
                    </label>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Örn: Ahmet Yılmaz"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      Müşteri WhatsApp Numarası
                    </label>
                    <input
                      type="tel"
                      value={whatsappPhone}
                      onChange={(e) => setWhatsappPhone(e.target.value)}
                      placeholder="05XX XXX XX XX"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      Seçilen Paket
                    </label>
                    <select
                      value={selectedPackageId}
                      onChange={(e) => setSelectedPackageId(e.target.value as PackageId)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-semibold text-white focus:outline-none focus:border-emerald-500"
                    >
                      {PACKAGES.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      Ödeme Planı
                    </label>
                    <select
                      value={billingCycle}
                      onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-semibold text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="monthly">Aylık Ödeme</option>
                      <option value="yearly">Yıllık Ödeme (%20 İndirimli)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      Masa / Terminal Sayısı
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={terminalCount}
                      onChange={(e) => setTerminalCount(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-emerald-500 tabular-nums"
                    />
                    <p className="text-[10px] text-slate-400">
                      Pakette {selectedPlan.includedTerminals} adet dahil · Ek terminal +{formatTL(EXTRA_TERMINAL_MONTHLY, 0)}/ay
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      Ekstra İskonto Oranı (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={extraDiscountPct}
                      onChange={(e) => setExtraDiscountPct(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-emerald-500 tabular-nums"
                    />
                    <p className="text-[10px] text-slate-400">
                      Satış kapanışına özel %0 – %50 arası iskonto
                    </p>
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      Kurulum / Eğitim Notu
                    </label>
                    <textarea
                      rows={3}
                      value={setupNote}
                      onChange={(e) => setSetupNote(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 leading-relaxed"
                    />
                  </div>
                </div>

                {/* Primary Actions */}
                <div className="pt-2 border-t border-slate-800 flex flex-col gap-2.5">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-colors min-h-[50px] shadow-lg shadow-emerald-950/50"
                  >
                    <Send size={16} /> 📲 Müşteriye WhatsApp&apos;tan Gönder
                  </a>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleCopyText}
                      className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100 flex items-center justify-center gap-2 min-h-[44px]"
                    >
                      {copied ? (
                        <>
                          <CheckCircle2 size={14} className="text-emerald-400" /> Kopyalandı!
                        </>
                      ) : (
                        <>
                          <Copy size={14} /> Metni Kopyala
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handlePrintQuote}
                      className="py-2.5 px-4 rounded-xl bg-orange-500 hover:bg-orange-400 text-xs font-extrabold text-white flex items-center justify-center gap-2 min-h-[44px]"
                    >
                      <Printer size={14} /> Teklifi Yazdır / PDF İndir
                    </button>
                  </div>
                </div>
              </div>

              {/* RIGHT: FORMAL PDF QUOTE PREVIEW CARD (Printable A4 Sheet) */}
              <div className="quote-print-sheet rounded-2xl bg-white text-slate-900 border border-slate-300 shadow-xl p-6 space-y-5">
                {/* Letterhead */}
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center text-white font-extrabold text-sm">
                        C
                      </div>
                      <div>
                        <p className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                          Chef<span className="text-orange-500">OS</span>
                        </p>
                        <p className="text-[11px] font-semibold text-slate-500">
                          Restoran &amp; Kafe Otomasyon Sistemleri
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="text-right text-xs">
                    <p className="font-extrabold text-slate-900 flex items-center justify-end gap-1">
                      <FileText size={14} className="text-orange-500" /> RESMİ FİYAT TEKLİFİ
                    </p>
                    <p className="font-mono text-slate-600 mt-0.5 tabular-nums">{quoteNo}</p>
                    <p className="text-slate-500">
                      Tarih: {todayStr} · Geçerlilik: {validUntilStr}
                    </p>
                  </div>
                </div>

                {/* Recipient Block */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs">
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase">
                      Teklif Hazırlanan İşletme
                    </p>
                    <p className="font-extrabold text-slate-900 mt-0.5 flex items-center gap-1.5">
                      <Building2 size={13} className="text-orange-500 shrink-0" />
                      {businessName.trim() || 'Belirtilmedi'}
                    </p>
                    {contactName.trim() && (
                      <p className="text-slate-600 mt-0.5">Yetkili: {contactName.trim()}</p>
                    )}
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">
                      İletişim &amp; Plan
                    </p>
                    <p className="font-mono font-semibold text-slate-800 mt-0.5 tabular-nums">
                      {whatsappPhone.trim() || 'Telefon girilmedi'}
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      {billingCycle === 'yearly' ? 'Yıllık (%20 İndirimli)' : 'Aylık'} ·{' '}
                      {pricing.safeTerminals} Masa/Terminal
                    </p>
                  </div>
                </div>

                {/* Pricing Breakdown Table */}
                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 text-slate-600 font-bold">
                      <tr>
                        <th className="px-3.5 py-2.5">Kalem / Hizmet</th>
                        <th className="px-3.5 py-2.5 text-right">Süre</th>
                        <th className="px-3.5 py-2.5 text-right">Tutar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="px-3.5 py-2.5">
                          <p className="font-bold text-slate-900">{selectedPlan.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {selectedPlan.includedTerminals} masa/terminal dahil · {selectedPlan.subtitle}
                          </p>
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono text-slate-600">
                          {pricing.months} ay
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {formatTL(pricing.listMonthlyBase * pricing.months, 0)}
                        </td>
                      </tr>

                      {pricing.extraTerminals > 0 && (
                        <tr>
                          <td className="px-3.5 py-2.5">
                            <p className="font-semibold text-slate-800">
                              Ek Masa / Terminal Lisansı ({pricing.extraTerminals} adet)
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {formatTL(EXTRA_TERMINAL_MONTHLY, 0)} / ay × {pricing.extraTerminals}
                            </p>
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono text-slate-600">
                            {pricing.months} ay
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                            {formatTL(pricing.listMonthlyExtra * pricing.months, 0)}
                          </td>
                        </tr>
                      )}

                      {pricing.yearlySavings > 0 && (
                        <tr className="bg-emerald-50/70">
                          <td className="px-3.5 py-2 font-semibold text-emerald-800" colSpan={2}>
                            Yıllık Ödeme İndirimi (%20)
                          </td>
                          <td className="px-3.5 py-2 text-right font-mono font-bold text-emerald-700 tabular-nums">
                            -{formatTL(pricing.yearlySavings, 0)}
                          </td>
                        </tr>
                      )}

                      {pricing.extraDiscountAmount > 0 && (
                        <tr className="bg-orange-50/70">
                          <td className="px-3.5 py-2 font-semibold text-orange-800" colSpan={2}>
                            Özel Satış İskontosu (%{pricing.safeExtraDiscount})
                          </td>
                          <td className="px-3.5 py-2 text-right font-mono font-bold text-orange-700 tabular-nums">
                            -{formatTL(pricing.extraDiscountAmount, 0)}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Ara Toplam (KDV Hariç)</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatTL(pricing.netTotal, 2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>KDV (%20)</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatTL(pricing.vatAmount, 2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline pt-2 border-t border-slate-300 text-slate-900">
                    <span className="text-sm font-extrabold">KDV Dahil Genel Toplam</span>
                    <span className="font-mono text-2xl font-extrabold text-emerald-700 tabular-nums">
                      {formatTL(pricing.grossTotal, 2)}
                    </span>
                  </div>
                  {billingCycle === 'yearly' && (
                    <p className="text-[11px] text-slate-500 text-right tabular-nums">
                      Aylık net karşılığı: {formatTL(pricing.effectiveMonthlyNet, 0)} + KDV
                    </p>
                  )}
                </div>

                {/* Included Features Summary */}
                <div className="space-y-2">
                  <p className="text-[11px] font-extrabold text-slate-800 uppercase">
                    Pakete Dahil Modüller
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-700">
                    {selectedPlan.features.map((feat) => (
                      <div key={feat} className="flex items-start gap-1.5">
                        <Check size={13} className="text-emerald-600 shrink-0 mt-0.5" strokeWidth={2.5} />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Setup Note & Footer */}
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-slate-700 leading-relaxed">
                  <span className="font-bold text-slate-900">Kurulum &amp; Eğitim Notu: </span>
                  {setupNote.trim() || 'Standart kurulum ve online eğitim dahildir.'}
                </div>

                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                    <ShieldCheck size={14} className="text-emerald-600" />
                    ChefOS Kurumsal Satış Güvencesi
                  </span>
                  <span>destek@chefos.tr · 7 Gün Geçerli Teklif</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
