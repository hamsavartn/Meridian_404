'use client';

import React, { useState } from 'react';
import { LOCALES, type LocaleCode } from '@/locales';
import { useLocale } from '@/contexts/LocaleContext';

export function LocaleSwitcher({ className = '' }: { className?: string }) {
  const { locale, setLocale, dict } = useLocale();
  const [announced, setAnnounced] = useState(false);

  const handleSelect = (code: LocaleCode) => {
    if (code === locale) return;
    setLocale(code);
    setAnnounced(true);
  };

  return (
    <div className={`inline-flex items-center ${className}`}>
      <div
        role="group"
        aria-label={dict.nav.languageLabel}
        className="inline-flex items-center rounded-[2px] border border-cabinet-ridge bg-cabinet-blackout p-0.5 gap-0.5"
      >
        {LOCALES.map((item) => {
          const isActive = locale === item.code;
          return (
            <button
              key={item.code}
              type="button"
              lang={item.code}
              onClick={() => handleSelect(item.code)}
              aria-pressed={isActive}
              aria-label={`${item.buttonLabel} — ${item.nativeName}`}
              className={`min-h-[44px] min-w-[44px] px-3 py-1.5 text-xs font-mono font-bold rounded-[2px] border transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor focus-visible:outline-offset-2 ${
                isActive
                  ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor shadow-phosphor-glow'
                  : 'bg-cabinet-blackout border-transparent text-bone-lettering hover:border-cabinet-ridge hover:text-tuning-phosphor'
              }`}
            >
              {item.buttonLabel}
            </button>
          );
        })}
      </div>

      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announced ? dict.notFound.sr.localeSwitched : ''}
      </span>
    </div>
  );
}
