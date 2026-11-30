'use client';

import React from 'react';
import { SiteNav } from '@/components/nav/SiteNav';
import { SiteFooter } from '@/components/nav/SiteFooter';
import { FieldNotesFilter } from '@/components/archive/FieldNotesFilter';
import { FIELD_NOTES } from '@/data/field-notes';
import { useLocale } from '@/contexts/LocaleContext';

export function FieldNotesView() {
  const { dict } = useLocale();
  const fn = dict.fieldNotes;

  return (
    <div className="min-h-screen flex flex-col bg-cabinet-blackout text-bone-lettering font-mono">
      <SiteNav />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-8">
        <div className="space-y-2 border-b border-cabinet-ridge/60 pb-4">
          <div className="text-xs text-tuning-phosphor font-bold tracking-widest uppercase">
            {fn.kicker}
          </div>
          <h1 className="text-3xl md:text-4xl font-bold font-sans text-bone-lettering uppercase">
            {fn.title}
          </h1>
          <p className="text-xs text-bone-muted">{fn.subline}</p>
        </div>

        <FieldNotesFilter notes={FIELD_NOTES} />
      </main>

      <SiteFooter />
    </div>
  );
}
