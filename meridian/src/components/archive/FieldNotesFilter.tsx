'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { FieldNote } from '@/data/field-notes';
import { useLocale } from '@/contexts/LocaleContext';

export function FieldNotesFilter({ notes }: { notes: FieldNote[] }) {
  const { dict } = useLocale();
  const fn = dict.fieldNotes;
  const fnx = dict.micrositeUi.fieldNotesExtras;
  const [filter, setFilter] = useState<string>('ALL');

  const labelForType = (t: string) =>
    t === 'ALL'
      ? fn.allTypes
      : t === 'OBSERVATION'
        ? fnx.typeObservation
        : t === 'ANOMALY_LOG'
          ? fnx.typeAnomaly
          : t === 'MAINTENANCE'
            ? fnx.typeMaintenance
            : fnx.typeExpedition;

  const filtered = filter === 'ALL' ? notes : notes.filter((n) => n.type === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={fnx.filterGroupAria}>
        {['ALL', 'OBSERVATION', 'ANOMALY_LOG', 'MAINTENANCE', 'EXPEDITION'].map((t) => {
          const active = filter === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              aria-pressed={active}
              className={`min-h-[44px] px-3 py-1.5 rounded-[2px] text-xs font-bold border transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
                active
                  ? 'bg-bone-lettering border-bone-lettering text-cabinet-blackout'
                  : 'bg-[#0e0609] border-cabinet-ridge text-bone-muted hover:text-bone-lettering'
              }`}
            >
              {labelForType(t)}
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        {filtered.map((note) => {
          const badgeTone =
            note.type === 'ANOMALY_LOG'
              ? 'text-recording-ink border-recording-ink/50 bg-[#2a1014]'
              : note.type === 'MAINTENANCE'
              ? 'text-tuning-phosphor border-tuning-phosphor/50 bg-[#122616]'
              : 'text-bone-lettering border-cabinet-ridge bg-[#0c0508]';

          return (
            <article
              key={note.slug}
              className="p-5 bg-cabinet-surface border border-cabinet-ridge rounded-sm hover:border-bone-lettering transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 group"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-tuning-phosphor font-bold">{note.date}</span>
                  <span className="text-bone-muted">·</span>
                  <span className="text-bone-lettering font-bold">{note.author}</span>
                  <span className="text-bone-muted">·</span>
                  <span className={`px-2 py-0.5 rounded border font-bold text-xs ${badgeTone}`}>
                    {note.type}
                  </span>
                </div>

                <h2 className="text-base md:text-lg font-bold font-sans text-bone-lettering group-hover:text-tuning-phosphor transition-colors">
                  <Link href={`/field-notes/${note.slug}`}>{note.title}</Link>
                </h2>

                <p className="text-sm text-dial-warm leading-relaxed line-clamp-2 max-w-[70ch]">
                  {note.excerpt}
                </p>
              </div>

              <div className="self-end md:self-center">
                <Link
                  href={`/field-notes/${note.slug}`}
                  className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-[2px] bg-[#0e0609] border border-cabinet-ridge text-bone-lettering text-xs font-bold hover:border-tuning-phosphor hover:text-tuning-phosphor transition-colors whitespace-nowrap"
                >
                  {fn.readLog}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
