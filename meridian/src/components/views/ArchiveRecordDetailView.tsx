'use client';

import React from 'react';
import Link from 'next/link';
import { SiteNav } from '@/components/nav/SiteNav';
import { SiteFooter } from '@/components/nav/SiteFooter';
import { useLocale } from '@/contexts/LocaleContext';
import type { ArchiveRecordContent } from '@/data/archive-records';

export function ArchiveRecordDetailView({
  record,
  related,
}: {
  record: ArchiveRecordContent;
  related: ArchiveRecordContent[];
}) {
  const { dict } = useLocale();
  const s = dict.micrositeUi.slugPages;
  const ax = dict.micrositeUi.archiveExtras;

  const localizedClass =
    record.classification === 'RESTRICTED'
      ? ax.classRestricted
      : record.classification === 'ARCHIVED'
        ? ax.classArchived
        : ax.classUnrestricted;

  return (
    <div className="min-h-screen flex flex-col bg-cabinet-blackout text-bone-lettering font-mono">
      <SiteNav />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-bone-muted">
          <Link href="/archive" className="min-h-[44px] inline-flex items-center hover:text-tuning-phosphor">
            {s.backToArchive}
          </Link>
          <span>/</span>
          <span className="text-tuning-phosphor font-bold">{record.accession}</span>
        </div>

        {/* Record Primary Document Container */}
        <article className="p-6 md:p-8 bg-cabinet-surface border-2 border-cabinet-ridge rounded-sm space-y-6 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-cabinet-ridge/70">
            <div>
              <div className="text-xs text-tuning-phosphor tracking-widest font-bold uppercase">
                {s.telemetryReadoutHeading}
              </div>
              <h1 className="text-2xl md:text-3xl font-bold font-sans text-bone-lettering uppercase mt-1">
                {record.title}
              </h1>
            </div>

            <div className="text-right">
              <span
                className={`px-2.5 py-1 rounded text-xs font-bold uppercase ${
                  record.classification === 'RESTRICTED'
                    ? 'bg-[#2a1216] text-recording-ink border border-recording-ink/70'
                    : 'bg-[#122616] text-tuning-phosphor border border-tuning-phosphor/60'
                }`}
              >
                {localizedClass}
              </span>
            </div>
          </div>

          {/* Telemetry Vectors Matrix */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-y border-cabinet-ridge/60 text-xs">
            <div>
              <div className="text-xs text-bone-muted uppercase">{s.accessionLabel}</div>
              <div className="text-bone-lettering font-bold mt-0.5">{record.accession}</div>
            </div>
            <div>
              <div className="text-xs text-bone-muted uppercase">{s.dateLabel}</div>
              <div className="text-bone-lettering font-bold mt-0.5">{record.date}</div>
            </div>
            <div>
              <div className="text-xs text-bone-muted uppercase">{s.intensityLabel}</div>
              <div className="text-tuning-phosphor font-bold mt-0.5">{record.fieldStrength}</div>
            </div>
            <div>
              <div className="text-xs text-bone-muted uppercase">{s.inclinationLabel}</div>
              <div className="text-bone-lettering font-bold mt-0.5">{record.inclination}</div>
            </div>
          </div>

          {/* Vector Angular & Anomaly Coordinates */}
          <div className="grid grid-cols-2 gap-3 text-xs pb-3 border-b border-cabinet-ridge/40">
            <div>
              <span className="text-bone-muted">{s.declinationLabel}: </span>
              <span className="text-bone-lettering font-bold">{record.declination}</span>
            </div>
            <div>
              <span className="text-bone-muted">{dict.notFound.receiver.carrierLabel}: </span>
              <span className="text-recording-ink font-bold">{record.anomalyIndex} / 10.0</span>
            </div>
          </div>

          <div className="space-y-4 text-xs md:text-sm text-dial-warm leading-relaxed whitespace-pre-line pt-2 max-w-[72ch]">
            {record.fullText}
          </div>

          <div className="pt-4 border-t border-cabinet-ridge/60 flex flex-wrap items-center justify-between gap-2 text-xs text-bone-muted">
            <div>
              {s.loggedByLabel}: <strong className="text-bone-lettering">{record.technicianName}</strong>
            </div>
            <div>{s.simulatedBadge}</div>
          </div>
        </article>

        {/* Related Archive Records */}
        {related.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-bone-muted">
              {s.crossRefHeading}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {related.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/archive/${rel.slug}`}
                  className="p-3 bg-cabinet-surface border border-cabinet-ridge rounded-sm hover:border-tuning-phosphor transition-colors block space-y-1"
                >
                  <div className="text-xs text-tuning-phosphor font-bold">{rel.accession}</div>
                  <div className="text-xs font-bold text-bone-lettering line-clamp-1">{rel.title}</div>
                  <div className="text-xs text-bone-muted">{rel.date}</div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
