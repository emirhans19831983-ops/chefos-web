/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  FileBarChart2,
  LayoutGrid,
  QrCode,
  RotateCcw,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';

export type DemoGuideStepId = 1 | 2 | 3 | 4 | 5;

export interface DemoGuideStepDef {
  id: DemoGuideStepId;
  title: string;
  actionLabel: string;
  salesNote: string;
  icon: React.ReactNode;
}

export const DEMO_GUIDE_STEPS: DemoGuideStepDef[] = [
  {
    id: 1,
    title: 'Adım 1: Hızlı Masa & Akıllı Öneri (Upsell)',
    actionLabel: 'Bu Ekrana Git',
    salesNote:
      'Garson sipariş alırken sistem yanına tatlı/içecek önerir, cironuzu %15 artırır.',
    icon: <LayoutGrid size={16} />,
  },
  {
    id: 2,
    title: 'Adım 2: El Terminali Masrafına Son',
    actionLabel: 'Bu Ekrana Git',
    salesNote:
      'Cihaz parası ödemezsiniz; garsonlar kendi telefonundan sipariş girer, mutfak hazır deyince telefonuna bildirim düşer.',
    icon: <Smartphone size={16} />,
  },
  {
    id: 3,
    title: 'Adım 3: QR Menü & Masadan Sipariş',
    actionLabel: 'Bu Ekrana Git',
    salesNote:
      'Müşteri masadaki QR kodu okutup sipariş verir, yoğun saatlerde garson beklemez.',
    icon: <QrCode size={16} />,
  },
  {
    id: 4,
    title: 'Adım 4: İnternet Kesilse Bile Durmayan Kasa',
    actionLabel: 'Bu Ekrana Git',
    salesNote:
      'İnternetiniz kopsa bile adisyon ve ödeme almaya devam edersiniz, gelince otomatik aktarır.',
    icon: <WifiOff size={16} />,
  },
  {
    id: 5,
    title: 'Adım 5: Muhasebecinizi Üzmeyen Tek Tuş Aktarım',
    actionLabel: 'Bu Ekrana Git',
    salesNote:
      'Mali müşavirinizin mevcut programını (Logo, Zirve, Paraşüt) bozmuyoruz; akşam tek tuşla Z raporunu ve yemek kartı komisyonlarını aktarıyoruz.',
    icon: <FileBarChart2 size={16} />,
  },
];

interface ChefDemoGuideDrawerProps {
  isOpen: boolean;
  completedSteps: DemoGuideStepId[];
  activeStepId: DemoGuideStepId | null;
  onClose: () => void;
  onRunStep: (stepId: DemoGuideStepId) => void;
  onResetGuide: () => void;
}

export const ChefDemoGuideDrawer: React.FC<ChefDemoGuideDrawerProps> = ({
  isOpen,
  completedSteps,
  activeStepId,
  onClose,
  onRunStep,
  onResetGuide,
}) => {
  if (!isOpen) return null;

  const doneCount = completedSteps.length;
  const totalCount = DEMO_GUIDE_STEPS.length;
  const progressPct = Math.round((doneCount / totalCount) * 100);

  return (
    <aside
      aria-label="Canlı Sunum Asistanı"
      className="no-print fixed top-[108px] right-0 bottom-0 z-40 w-full max-w-[370px] bg-[#0F172A]/95 backdrop-blur-md border-l border-slate-700/80 shadow-2xl flex flex-col"
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-slate-800 flex items-start justify-between gap-3 shrink-0">
        <div>
          <h2 className="text-sm font-extrabold text-white">
            Canlı Sunum Asistanı
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Satış temsilcisi için 5 adımlı demo akışı
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors shrink-0"
          aria-label="Sunum rehberini gizle"
        >
          <X size={16} />
        </button>
      </div>

      {/* Progress Tracker */}
      <div className="px-4 py-3 border-b border-slate-800/80 bg-slate-950/40 shrink-0 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-slate-300">Sunum İlerlemesi</span>
          <span className="font-mono font-bold text-orange-400 tabular-nums">
            {doneCount}/{totalCount} tamamlandı
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* 5-Step Interactive Script List */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {DEMO_GUIDE_STEPS.map((step) => {
          const isDone = completedSteps.includes(step.id);
          const isActive = activeStepId === step.id;

          return (
            <div
              key={step.id}
              className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
                isActive
                  ? 'bg-orange-500/10 border-orange-500/65'
                  : isDone
                  ? 'bg-emerald-950/25 border-emerald-500/45'
                  : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      isDone
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : isActive
                        ? 'bg-orange-500/20 text-orange-400'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {step.icon}
                  </span>
                  <h3 className="text-xs font-extrabold text-white leading-snug">
                    {step.title}
                  </h3>
                </div>

                {isDone ? (
                  <CheckCircle2
                    size={18}
                    className="text-emerald-400 shrink-0 mt-0.5"
                    aria-label="Tamamlandı"
                  />
                ) : (
                  <Circle
                    size={18}
                    className="text-slate-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80 text-[11px] leading-relaxed text-slate-300">
                <span className="font-bold text-orange-400">Satış Notu: </span>
                &ldquo;{step.salesNote}&rdquo;
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] font-semibold text-slate-400">
                  {isDone ? 'Gösterildi' : 'Bekliyor'}
                </span>
                <button
                  type="button"
                  onClick={() => onRunStep(step.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-extrabold transition-colors min-h-[38px] whitespace-nowrap ${
                    isActive
                      ? 'bg-orange-500 hover:bg-orange-400 text-white'
                      : isDone
                      ? 'bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/50 text-emerald-200'
                      : 'bg-orange-500 hover:bg-orange-400 text-white'
                  }`}
                >
                  <span>{step.actionLabel}</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer: Reset Presentation */}
      <div className="p-3.5 border-t border-slate-800 bg-slate-950/60 shrink-0 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onResetGuide}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 min-h-[42px] transition-colors"
        >
          <RotateCcw size={14} /> Sunumu Sıfırla
        </button>
      </div>
    </aside>
  );
};
