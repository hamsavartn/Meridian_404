'use client';

import React from 'react';
import Link from 'next/link';
import { useLocale } from '@/contexts/LocaleContext';

export function SiteFooter() {
  const { dict } = useLocale();

  return (
    <footer className="w-full bg-[#0c0508] border-t border-cabinet-ridge text-bone-muted font-mono text-xs py-8 mt-auto">
      <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <div className="text-bone-lettering font-bold tracking-wider uppercase mb-2">
            {dict.footer.stationTitle}
          </div>
          <p className="text-xs leading-relaxed text-bone-muted">
            {dict.footer.stationDesc}
          </p>
        </div>

        <div>
          <div className="text-recording-ink font-bold tracking-wider uppercase mb-2">
            {dict.footer.routesHeading}
          </div>
          <ul className="space-y-1.5 text-xs">
            <li>
              <Link href="/" className="hover:text-tuning-phosphor py-1 inline-block">
                {dict.footer.routeHome}
              </Link>
            </li>
            <li>
              <Link href="/observatory" className="hover:text-tuning-phosphor py-1 inline-block">
                {dict.footer.routeObservatory}
              </Link>
            </li>
            <li>
              <Link href="/archive" className="hover:text-tuning-phosphor py-1 inline-block">
                {dict.footer.routeArchive}
              </Link>
            </li>
            <li>
              <Link href="/research" className="hover:text-tuning-phosphor py-1 inline-block">
                {dict.footer.routeResearch}
              </Link>
            </li>
            <li>
              <Link href="/field-notes" className="hover:text-tuning-phosphor py-1 inline-block">
                {dict.footer.routeFieldNotes}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <div className="text-recording-ink font-bold tracking-wider uppercase mb-2">
            {dict.footer.systemHeading}
          </div>
          <p className="text-xs leading-relaxed text-bone-muted">
            {dict.footer.systemBand}
            <br />
            {dict.footer.systemEvent}
            <br />
            {dict.footer.systemWorld}
          </p>
          <div className="mt-3 text-xs text-bone-muted">
            {dict.footer.disclosure}
          </div>
        </div>
      </div>
    </footer>
  );
}
