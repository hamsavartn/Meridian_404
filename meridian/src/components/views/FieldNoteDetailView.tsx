'use client';

import React from 'react';
import Link from 'next/link';
import { SiteNav } from '@/components/nav/SiteNav';
import { SiteFooter } from '@/components/nav/SiteFooter';
import { useLocale } from '@/contexts/LocaleContext';
import type { FieldNote } from '@/data/field-notes';
import type { ArchiveRecordContent } from '@/data/archive-records';

export function FieldNoteDetailView({
  note,
  linkedArchive,
}: {
  note: FieldNote;
  linkedArchive?: ArchiveRecordContent;
}) {
  const { dict } = useLocale();
  const s = dict.micrositeUi.slugPages;
  const fnx = dict.micrositeUi.fieldNotesExtras;

  const localizedType =
    note.type === 'ANOMALY_LOG'
      ? fnx.typeAnomaly
      : note.type === 'MAINTENANCE'
        ? fnx.typeMaintenance
        : note.type === 'EXPEDITION'
          ? fnx.typeExpedition
          : fnx.typeObservation;

  return (
    <div className="min-h-screen flex flex-col bg-cabinet-blackout text-bone-lettering font-mono">
      <SiteNav />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center gap-2 text-xs text-bone-muted">
          <Link href="/field-notes" className="min-h-[44px] inline-flex items-center hover:text-tuning-phosphor underline-offset-4 hover:underline">
            {s.backToFieldNotes}
          </Link>
          <span>/</span>
          <span className="text-tuning-phosphor font-bold">{localizedType}</span>
        </div>

        <article className="p-6 md:p-8 bg-cabinet-surface border-2 border-cabinet-ridge rounded-sm space-y-6 shadow-lg relative">
          <div className="border-b border-cabinet-ridge/70 pb-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-tuning-phosphor font-bold tracking-widest uppercase">
                {s.operatorLogbookBadge}
              </span>
              <span className="px-2 py-0.5 rounded bg-cabinet-recessed border border-cabinet-ridge/70 text-bone-lettering font-bold">
                {localizedType}
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold font-sans text-bone-lettering uppercase">
              {note.title}
            </h1>
            <div className="flex flex-wrap gap-4 text-xs text-bone-muted pt-1">
              <span>
                {s.dateLoggedLabel}: <strong className="text-bone-lettering">{note.date}</strong>
              </span>
              <span>
                {s.observerLabel}: <strong className="text-bone-lettering">{note.author}</strong>
              </span>
            </div>
          </div>

          <blockquote className="p-4 bg-cabinet-recessed border border-recording-ink/50 rounded-[2px] text-xs md:text-sm text-bone-lettering italic leading-relaxed">
            &ldquo;{note.excerpt}&rdquo;
          </blockquote>

          <div className="space-y-4 text-xs md:text-sm text-dial-warm leading-relaxed whitespace-pre-line max-w-[72ch]">
            {note.content}
          </div>

          {linkedArchive && (
            <div className="p-4 bg-[#101e14] border border-tuning-phosphor/60 rounded-sm flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs text-tuning-phosphor font-bold uppercase tracking-wider">
                  {s.linkedArchiveHeading}
                </div>
                <div className="text-xs font-bold text-bone-lettering">
                  {linkedArchive.accession} — {linkedArchive.title}
                </div>
              </div>
              <Link
                href={`/archive/${linkedArchive.slug}`}
                className="min-h-[44px] inline-flex items-center px-3.5 py-2 rounded-[2px] bg-[#122616] border border-tuning-phosphor text-tuning-phosphor text-xs font-bold hover:bg-tuning-phosphor hover:text-cabinet-blackout transition-colors"
              >
                {s.openArchiveBtn}
              </Link>
            </div>
          )}

          <div className="pt-4 border-t border-cabinet-ridge/60 flex flex-wrap items-center justify-between gap-3 text-xs text-bone-muted">
            <span>{s.simulatedBadge}</span>
            <Link href="/field-notes" className="min-h-[44px] inline-flex items-center text-bone-lettering hover:underline font-bold">
              {s.backToFieldNotes}
            </Link>
          </div>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
