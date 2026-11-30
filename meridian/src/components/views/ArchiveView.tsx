'use client';

import React from 'react';
import { SiteNav } from '@/components/nav/SiteNav';
import { SiteFooter } from '@/components/nav/SiteFooter';
import { ArchiveSearch } from '@/components/archive/ArchiveSearch';
import { ARCHIVE_RECORDS } from '@/data/archive-records';
import { useLocale } from '@/contexts/LocaleContext';

export function ArchiveView() {
  const { dict } = useLocale();
  const a = dict.archive;

  return (
    <div className="min-h-screen flex flex-col bg-cabinet-blackout text-bone-lettering font-mono">
      <SiteNav />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-8">
        <div className="space-y-2 border-b border-cabinet-ridge/60 pb-4">
          <div className="text-xs text-tuning-phosphor font-bold tracking-widest uppercase">
            {a.kicker}
          </div>
          <h1 className="text-3xl md:text-4xl font-bold font-sans text-bone-lettering uppercase">
            {a.title}
          </h1>
          <p className="text-xs text-bone-muted">{a.subline}</p>
        </div>

        <ArchiveSearch initialRecords={ARCHIVE_RECORDS} />
      </main>

      <SiteFooter />
    </div>
  );
}
