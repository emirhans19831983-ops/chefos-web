import { MessageCircle } from 'lucide-react';

export function FloatingWhatsApp() {
  return (
    <a
      href="https://wa.me/905078359946"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp Canlı Destek"
      className="fixed bottom-20 right-4 md:bottom-5 md:right-5 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 md:px-4 md:py-3 rounded-full bg-[#10B981] hover:bg-emerald-600 text-white text-xs md:text-sm font-bold shadow-lg transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981]"
    >
      <MessageCircle className="w-4 h-4 md:w-5 md:h-5 shrink-0" />
      <span className="whitespace-nowrap">WhatsApp Canlı Destek</span>
    </a>
  );
}
