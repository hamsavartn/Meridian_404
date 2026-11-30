'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale } from '@/contexts/LocaleContext';
import { useStationAudio } from '@/contexts/StationAudioContext';
import { LocaleSwitcher } from './LocaleSwitcher';
import { SoundToggleButton } from './SoundToggleButton';
import { StationAudioMixer } from './StationAudioMixer';

function NavLinks() {
  const pathname = usePathname();
  const { dict } = useLocale();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '/', label: dict.nav.home },
    { href: '/observatory', label: dict.nav.observatory },
    { href: '/archive', label: dict.nav.archive },
    { href: '/research', label: dict.nav.research },
    { href: '/field-notes', label: dict.nav.fieldNotes },
  ];

  return (
    <>
      <div className="hidden lg:flex items-center gap-3 xl:gap-5 text-xs">
        {navLinks.map((link) => {
          const isActive =
            link.href === '/'
              ? pathname === '/'
              : pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`py-2 tracking-wider uppercase transition-colors relative whitespace-nowrap focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
                isActive
                  ? 'text-tuning-phosphor font-bold'
                  : 'text-bone-muted hover:text-bone-lettering'
              }`}
            >
              {link.label}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-tuning-phosphor shadow-phosphor-glow" />
              )}
            </Link>
          );
        })}
        <div className="flex items-center gap-1.5 xl:gap-2 ml-1 xl:ml-2 pl-2.5 xl:pl-3 border-l border-cabinet-ridge">
          <SoundToggleButton />
          <LocaleSwitcher />
        </div>
      </div>

      <div className="flex lg:hidden items-center gap-2">
        <SoundToggleButton showMixerButton={false} />
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-expanded={mobileMenuOpen}
          className="min-h-[44px] min-w-[44px] px-2.5 text-bone-lettering hover:text-tuning-phosphor border border-cabinet-ridge rounded-[2px] focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
          aria-label={mobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
        >
          <span className="text-xs font-bold">{mobileMenuOpen ? '[×]' : '[≡]'}</span>
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden absolute top-full left-0 right-0 border-b border-cabinet-ridge bg-[#0e0609] px-4 py-3 space-y-1 z-50 shadow-xl">
          {navLinks.map((link) => {
            const isActive =
              link.href === '/'
                ? pathname === '/'
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block min-h-[44px] flex items-center px-2 text-xs tracking-wider uppercase rounded-[2px] ${
                  isActive
                    ? 'text-tuning-phosphor font-bold bg-[#122616]'
                    : 'text-bone-muted hover:text-bone-lettering'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <div className="pt-2 border-t border-cabinet-ridge/60">
            <StationAudioMixer />
          </div>
        </div>
      )}
    </>
  );
}

export function SiteNav() {
  const { dict } = useLocale();
  const { setScene } = useStationAudio();

  useEffect(() => {
    setScene('home');
  }, [setScene]);

  return (
    <nav
      className="w-full bg-[#0c0508] border-b border-cabinet-ridge text-bone-lettering font-mono sticky top-0 z-50"
      aria-label="Primary observatory navigation"
    >
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-2 relative">
        <Link
          href="/"
          className="flex items-center gap-2.5 group min-h-[44px] shrink-0 focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
        >
          <img
            src="/graphics/station-07-insignia.svg"
            alt=""
            width={30}
            height={30}
            aria-hidden="true"
            className="w-7 h-7 rounded-[2px] border border-cabinet-ridge shrink-0"
          />
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-widest uppercase text-bone-lettering group-hover:text-tuning-phosphor transition-colors">
              {dict.nav.brandTitle}
            </span>
            <span className="hidden xl:inline text-xs text-bone-muted tracking-wider">
              {dict.nav.brandSub}
            </span>
          </div>
        </Link>

        <Suspense fallback={<div className="text-xs text-bone-muted">NAV</div>}>
          <NavLinks />
        </Suspense>
      </div>
      <div className="lg:hidden border-t border-cabinet-ridge/50 px-4 py-1.5 flex items-center justify-between gap-2 bg-[#0a0406]">
        <span className="text-xs text-bone-muted truncate">{dict.nav.brandSub}</span>
        <LocaleSwitcher />
      </div>
    </nav>
  );
}
