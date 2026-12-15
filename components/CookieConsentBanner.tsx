'use client';

import React, { useState, useEffect } from 'react';
import { Cookie, X } from 'lucide-react';
import {
  COOKIE_CONSENT_KEY,
  CookieConsentValue,
  getBrowserCookie,
  setBrowserCookie,
} from '@/lib/customerCookies';

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = getBrowserCookie(COOKIE_CONSENT_KEY);
    if (!existing) {
      const timer = setTimeout(() => setVisible(true), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleChoice = (choice: CookieConsentValue) => {
    setBrowserCookie(COOKIE_CONSENT_KEY, choice, 60 * 60 * 24 * 365);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie preferences"
      className="fixed left-3 bottom-3.5 sm:left-4 sm:bottom-5 z-30 max-w-[calc(100vw-4.5rem)] sm:max-w-sm bg-white/95 backdrop-blur-xs border border-neutral-200 rounded-2xl shadow-lg p-3.5 text-xs text-neutral-700"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 font-bold text-black">
          <Cookie className="w-3.5 h-3.5 shrink-0" />
          <span>Cookies &amp; Personalization</span>
        </div>
        <button
          type="button"
          onClick={() => handleChoice('essential')}
          aria-label="Dismiss cookie notice"
          className="p-0.5 text-neutral-400 hover:text-black transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <p className="text-[11px] text-neutral-500 leading-relaxed mb-3">
        We use cookies to keep you optionally signed in, remember your checkout details, and recommend products from your browsing &amp; orders.
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleChoice('all')}
          className="flex-1 py-1.5 px-3 bg-black text-white rounded-lg text-[11px] font-bold hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          Accept Cookies
        </button>
        <button
          type="button"
          onClick={() => handleChoice('essential')}
          className="py-1.5 px-2.5 border border-neutral-300 text-neutral-700 rounded-lg text-[11px] font-semibold hover:border-black hover:text-black transition-colors cursor-pointer"
        >
          Essential Only
        </button>
      </div>
    </div>
  );
}
