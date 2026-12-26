import { useEffect, useState } from 'react';
import { ArrowRight, Headphones, KeyRound, X, Zap } from 'lucide-react';

interface PanelLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenLiveDemo: () => void;
  onStartTrial: () => void;
}

export function PanelLoginModal({
  isOpen,
  onClose,
  onOpenLiveDemo,
  onStartTrial,
}: PanelLoginModalProps) {
  const [businessCode, setBusinessCode] = useState('');
  const [showInfoNote, setShowInfoNote] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePortalContinue = (e: React.FormEvent) => {
    e.preventDefault();
    setShowInfoNote(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="panel-login-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-fade-slide bg-white rounded-3xl border border-slate-200/80 shadow-2xl max-w-md w-full overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-slate-200/80 flex items-center justify-between gap-4 bg-[#F8FAFC]">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </span>
            <div>
              <h2
                id="panel-login-title"
                className="font-display text-lg font-extrabold text-[#0F172A]"
              >
                ChefOS Bulut Panel Girişi
              </h2>
              <p className="text-xs text-[#475569]">İşletme &amp; Patron Yönetim Portalı</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Panel giriş penceresini kapat"
            className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0F172A] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <form onSubmit={handlePortalContinue} className="space-y-3">
            <div>
              <label
                htmlFor="portal-code"
                className="block text-xs font-bold text-[#0F172A] mb-1.5"
              >
                İşletme Kodu veya Kayıtlı Telefon
              </label>
              <input
                id="portal-code"
                type="text"
                value={businessCode}
                onChange={(e) => {
                  setBusinessCode(e.target.value);
                  if (showInfoNote) setShowInfoNote(false);
                }}
                placeholder="Örn. MODA-KAHVE veya 05XX..."
                className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 text-sm font-bold text-white bg-[#0F172A] hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              İşletme Paneline Bağlan
            </button>
          </form>

          {showInfoNote && (
            <div className="p-4 rounded-2xl bg-[#FFF7ED] border border-orange-200 text-xs text-[#0F172A] space-y-2 animate-fade-slide">
              <p className="font-bold text-[#EA580C]">
                Henüz aktif işletme paneliniz tanımlı değil mi?
              </p>
              <p className="text-[#475569] leading-relaxed">
                30 dakikada işletmenize özel bulut adresinizi açalım veya hemen aşağıdan
                interaktif ChefOS demo panelini test edin.
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLiveDemo();
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-bold text-[#0F172A] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200/80 rounded-xl transition-colors cursor-pointer"
            >
              <Zap className="w-4 h-4 text-[#EA580C]" />
              <span>İnteraktif Demo Paneline Geç</span>
              <ArrowRight className="w-4 h-4 text-[#475569]" />
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onStartTrial();
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-bold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl transition-colors cursor-pointer"
            >
              <span>15 Gün Ücretsiz Hesap Oluştur</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="pt-2 flex items-center justify-center gap-2 text-xs text-[#475569]">
            <Headphones className="w-3.5 h-3.5 text-[#10B981]" />
            <span>Kurulum &amp; Destek Hattı: 0507 835 99 46</span>
          </div>
        </div>
      </div>
    </div>
  );
}
