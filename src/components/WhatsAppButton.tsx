import { buildWhatsAppUrl } from "@/lib/contact";

export { buildWhatsAppUrl };

export function WhatsAppButton() {
  return (
    <div className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-[60] flex items-center gap-3 sm:bottom-6 sm:right-6">
      <a
        href={buildWhatsAppUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with WanderWorld on WhatsApp"
        className="group relative flex items-center gap-2.5 rounded-full bg-[#25D366] p-3.5 text-white shadow-elegant transition-all duration-300 hover:scale-110 hover:bg-[#20bd5a] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366] animate-whatsapp-pulse sm:p-4"
      >
        <span className="pointer-events-none hidden rounded-full bg-hero/95 px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-hero-foreground opacity-0 shadow-card transition-all duration-300 group-hover:opacity-100 sm:absolute sm:right-full sm:mr-3 sm:block sm:translate-x-2 sm:group-hover:translate-x-0">
          Chat on WhatsApp
        </span>
        <svg
          viewBox="0 0 32 32"
          aria-hidden="true"
          className="h-6 w-6 fill-current sm:h-7 sm:w-7"
        >
          <path d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.26.59 4.46 1.71 6.4L3.1 29.02l6.79-1.78a12.74 12.74 0 0 0 6.11 1.56h.01c7.06 0 12.8-5.74 12.8-12.8 0-3.42-1.33-6.63-3.75-9.05A12.72 12.72 0 0 0 16.004 3.2Zm7.45 18.21c-.31.88-1.82 1.68-2.53 1.79-.65.1-1.48.14-2.39-.15-.55-.18-1.26-.41-2.16-.8-3.8-1.64-6.28-5.47-6.47-5.72-.19-.25-1.55-2.06-1.55-3.93 0-1.87.98-2.79 1.33-3.17.35-.38.76-.48 1.01-.48.25 0 .51 0 .73.01.24.01.55-.09.86.66.31.76 1.07 2.61 1.16 2.8.09.19.16.41.03.66-.13.25-.19.41-.38.63-.19.22-.4.49-.57.66-.19.19-.39.39-.17.77.22.38.99 1.63 2.13 2.64 1.46 1.3 2.7 1.71 3.08 1.9.38.19.6.16.82-.1.22-.25.95-1.11 1.2-1.49.25-.38.51-.32.85-.19.35.13 2.21 1.04 2.59 1.23.38.19.63.28.73.44.09.16.09.91-.22 1.79Z" />
        </svg>
      </a>
    </div>
  );
}
