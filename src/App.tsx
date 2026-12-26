import { useState } from 'react';
import { Smartphone } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { IntegrationsStrip } from './components/IntegrationsStrip';
import { ValueStripAndShowcase } from './components/ValueStripAndShowcase';
import { PatronAndCostSection } from './components/PatronAndCostSection';
import { ComparisonAndStepsSection } from './components/ComparisonAndStepsSection';
import { PricingSection } from './components/PricingSection';
import { TestimonialsAndFaqSection } from './components/TestimonialsAndFaqSection';
import { DemoRequestForm } from './components/DemoRequestForm';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { PanelLoginModal } from './components/PanelLoginModal';
import { ChefOsPanelApp } from './chefos/ChefOsPanelApp';

export default function App() {
  const [prefillPackage, setPrefillPackage] = useState<string>('ChefOS Pro');
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [isPanelLoginOpen, setIsPanelLoginOpen] = useState<boolean>(false);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOpenDemo = () => {
    setIsDemoMode(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleBackToSite = () => {
    setIsDemoMode(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleStartFromDemo = () => {
    setIsDemoMode(false);
    window.setTimeout(() => {
      scrollTo('demo-talep');
    }, 60);
  };

  const handleSelectPackage = (pkgName: string) => {
    setPrefillPackage(pkgName);
    scrollTo('demo-talep');
  };

  // Gerçek ChefOS canlı demo paneli (çıkışta unmount olup verileri sıfırlar)
  if (isDemoMode) {
    return (
      <ChefOsPanelApp
        onBackToSite={handleBackToSite}
        onStartNow={handleStartFromDemo}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <Navbar
        onFreeTrial={() => scrollTo('demo-talep')}
        onOpenLiveDemo={handleOpenDemo}
        onOpenPanelLogin={() => setIsPanelLoginOpen(true)}
      />

      <main className="flex-1">
        <HeroSection
          onStartDemo={() => scrollTo('demo-talep')}
          onOpenLiveDemo={handleOpenDemo}
        />
        <IntegrationsStrip />
        <ValueStripAndShowcase />
        <PatronAndCostSection />
        <ComparisonAndStepsSection />
        <PricingSection onSelectPackage={handleSelectPackage} />
        <TestimonialsAndFaqSection />
        <DemoRequestForm prefillPackage={prefillPackage} />
      </main>

      <Footer />
      <FloatingWhatsApp />

      {/* Mobil Hızlı Dönüşüm Çubuğu (Sticky Mobile Bar) */}
      <div
        aria-label="Hızlı mobil işlemler"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-3 py-2.5 shadow-[0_-4px_20px_rgba(15,23,42,0.08)]"
      >
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleOpenDemo}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-bold text-[#0F172A] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 rounded-xl whitespace-nowrap cursor-pointer"
          >
            <Smartphone className="w-4 h-4 text-[#EA580C] shrink-0" />
            <span>Canlı Demo</span>
          </button>

          <button
            type="button"
            onClick={() => scrollTo('demo-talep')}
            className="inline-flex items-center justify-center py-2.5 px-3 text-xs font-bold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl whitespace-nowrap cursor-pointer"
          >
            15 Gün Ücretsiz Dene
          </button>
        </div>
      </div>

      {/* Bulut Panel Giriş Modalı */}
      <PanelLoginModal
        isOpen={isPanelLoginOpen}
        onClose={() => setIsPanelLoginOpen(false)}
        onOpenLiveDemo={handleOpenDemo}
        onStartTrial={() => scrollTo('demo-talep')}
      />
    </div>
  );
}
