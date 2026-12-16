'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Mail, Copy, Check, ExternalLink } from 'lucide-react';

const EMAIL_ADDRESS = 'dregital.shop@gmail.com';
const GMAIL_COMPOSE_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL_ADDRESS)}`;

export default function FloatingSocialLinks() {
  const [emailOpen, setEmailOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!emailOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setEmailOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEmailOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [emailOpen]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL_ADDRESS);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for older contexts
      const input = document.createElement('input');
      input.value = EMAIL_ADDRESS;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <aside
      ref={containerRef}
      aria-label="Quick contact links"
      className={`fixed right-2.5 bottom-3.5 sm:right-4 sm:bottom-5 z-30 flex flex-col items-end gap-1.5 transition-opacity duration-200 ${
        emailOpen ? 'opacity-100' : 'opacity-75 hover:opacity-100'
      }`}
    >
      {/* Compact Email Options Popover */}
      {emailOpen && (
        <div
          role="dialog"
          aria-label="Email options"
          className="absolute right-11 bottom-0 w-64 max-w-[calc(100vw-4rem)] bg-white border border-neutral-200 rounded-xl shadow-lg p-3 text-xs text-neutral-800 space-y-2"
        >
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-neutral-100">
            <span className="font-semibold text-neutral-900 truncate select-all">
              {EMAIL_ADDRESS}
            </span>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-neutral-200 hover:border-black text-[10px] font-semibold text-neutral-600 hover:text-black transition-colors shrink-0 cursor-pointer"
              title="Copy email address"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <a
              href={GMAIL_COMPOSE_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setEmailOpen(false)}
              className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-black text-white font-semibold hover:bg-neutral-800 transition-colors text-[11px]"
            >
              <span>Gmail</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={`mailto:${EMAIL_ADDRESS}`}
              onClick={() => setEmailOpen(false)}
              className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border border-neutral-300 text-neutral-700 font-semibold hover:border-black hover:text-black transition-colors text-[11px]"
            >
              <Mail className="w-3 h-3" />
              <span>Mail App</span>
            </a>
          </div>
        </div>
      )}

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

      {/* Messenger */}
      <a
        href="https://m.me/dregital"
        target="_blank"
        rel="noopener noreferrer"
        title="Messenger"
        aria-label="Chat with Dregital on Messenger"
        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 backdrop-blur-xs border border-neutral-200 shadow-xs flex items-center justify-center text-neutral-500 hover:text-[#0084FF] hover:border-neutral-300 hover:scale-105 transition-all duration-150"
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.477 2 2 6.145 2 11.259c0 2.913 1.454 5.512 3.726 7.21V22l3.405-1.869c.909.252 1.871.388 2.869.388 5.523 0 10-4.145 10-9.259C22 6.145 17.523 2 12 2zm1.002 12.469-2.548-2.717-4.97 2.717 5.467-5.803 2.611 2.717 4.907-2.717-5.467 5.803z"
          />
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
      <button
        type="button"
        onClick={() => setEmailOpen(prev => !prev)}
        title={`Email: ${EMAIL_ADDRESS}`}
        aria-label={`Email options for ${EMAIL_ADDRESS}`}
        aria-expanded={emailOpen}
        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 backdrop-blur-xs border shadow-xs flex items-center justify-center hover:scale-105 transition-all duration-150 cursor-pointer ${
          emailOpen
            ? 'border-black text-black bg-white'
            : 'border-neutral-200 text-neutral-500 hover:text-black hover:border-neutral-400'
        }`}
      >
        <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </button>
    </aside>
  );
}
