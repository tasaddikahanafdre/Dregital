'use client';

import React from 'react';
import { Mail } from 'lucide-react';

export default function FloatingSocialLinks() {
  return (
    <aside
      aria-label="Quick contact links"
      className="fixed right-2.5 bottom-3.5 sm:right-4 sm:bottom-5 z-30 flex flex-col gap-1.5 opacity-75 hover:opacity-100 transition-opacity duration-200"
    >
      {/* Facebook */}
      <a
        href="https://www.facebook.com/dregital"
        target="_blank"
        rel="noopener noreferrer"
        title="Facebook"
        aria-label="Dregital on Facebook"
        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 backdrop-blur-xs border border-neutral-200 shadow-xs flex items-center justify-center text-neutral-500 hover:text-[#1877F2] hover:border-neutral-300 hover:scale-105 transition-all duration-150"
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" aria-hidden="true">
          <path d="M13.5 21v-8.2h2.75l.41-3.2H13.5V7.55c0-.93.26-1.56 1.59-1.56h1.7V3.13c-.3-.04-1.31-.13-2.49-.13-2.46 0-4.15 1.5-4.15 4.26V9.6H7.35v3.2h2.8V21h3.35z" />
        </svg>
      </a>

      {/* WhatsApp */}
      <a
        href="https://wa.me/8801880644806"
        target="_blank"
        rel="noopener noreferrer"
        title="WhatsApp: 01880644806"
        aria-label="Chat on WhatsApp 01880644806"
        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 backdrop-blur-xs border border-neutral-200 shadow-xs flex items-center justify-center text-neutral-500 hover:text-[#25D366] hover:border-neutral-300 hover:scale-105 transition-all duration-150"
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.77 14.01c-.24.68-1.41 1.3-1.96 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.06-1.32-5.06-4.42-5.21-4.62-.15-.2-1.24-1.65-1.24-3.15 0-1.5.78-2.24 1.06-2.55.28-.31.61-.39.81-.39h.59c.19 0 .44-.07.69.53.24.6.83 2.04.9 2.19.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.17-.32.39-.45.52-.15.15-.31.31-.13.61.18.3.78 1.29 1.68 2.09 1.15 1.03 2.12 1.35 2.42 1.5.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.67-.15.28.1 1.74.82 2.04.97.3.15.5.22.57.35.08.13.08.73-.16 1.41z" />
        </svg>
      </a>

      {/* Email */}
      <a
        href="mailto:dregital.shop@gmail.com"
        title="Email: dregital.shop@gmail.com"
        aria-label="Email dregital.shop@gmail.com"
        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 backdrop-blur-xs border border-neutral-200 shadow-xs flex items-center justify-center text-neutral-500 hover:text-black hover:border-neutral-400 hover:scale-105 transition-all duration-150"
      >
        <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </a>
    </aside>
  );
}
