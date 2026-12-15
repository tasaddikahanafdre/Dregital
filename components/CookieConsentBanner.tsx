'use client';

import React, { useState, useEffect } from 'react';
import { Cookie, X } from 'lucide-react';

const COOKIE_CONSENT_KEY = 'dregital_cookie_consent';

type CookieConsentValue = 'all' | 'essential';

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const target = `${name}=`;
  for (const part of document.cookie.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(target)) {
      return decodeURIComponent(trimmed.slice(target.length));
    }
  }
  return null;
}

function setCookie(name: string, value: string, maxAgeSeconds = 60 * 60 * 24 * 365) {
  if (typeof document === 'undefined') return;
  const secure = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secure}`;
}

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = getCookie(COOKIE_CONSENT_KEY);
    if (!existing) {
      const timer = setTimeout(() => setVisible(true), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleChoice = (choice: CookieConsentValue) => {
    setCookie(COOKIE_CONSENT_KEY, choice);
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
          <span>Cookies</span>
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
        We use cookies to keep your shopping bag working smoothly and remember your preferences.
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
