'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { SiteNav } from '@/components/nav/SiteNav';
import { SiteFooter } from '@/components/nav/SiteFooter';
import { GeoGlobe } from '@/components/three/GeoGlobe';
import { ARCHIVE_RECORDS } from '@/data/archive-records';
import { FIELD_NOTES } from '@/data/field-notes';
import { STATION_CANONICAL_METRICS } from '@/data/station-constants';
import { useLocale } from '@/contexts/LocaleContext';
import { useStationAudio } from '@/contexts/StationAudioContext';

export function HomeView() {
  const { dict } = useLocale();
  const { setScene } = useStationAudio();
  const h = dict.home;
  const ax = dict.micrositeUi.archiveExtras;
  const fnx = dict.micrositeUi.fieldNotesExtras;

  useEffect(() => {
    setScene('home');
  }, [setScene]);

  const featuredRecord = ARCHIVE_RECORDS[0];
  const recentNotes = FIELD_NOTES.slice(0, 3);

  const localizeClass = (cls: string) =>
    cls === 'RESTRICTED'
      ? ax.classRestricted
      : cls === 'ARCHIVED'
        ? ax.classArchived
        : ax.classUnrestricted;

  const localizeNoteType = (t: string) =>
    t === 'ANOMALY_LOG'
      ? fnx.typeAnomaly
      : t === 'MAINTENANCE'
        ? fnx.typeMaintenance
        : t === 'EXPEDITION'
          ? fnx.typeExpedition
          : fnx.typeObservation;

  const metrics = [
    {
      label: h.metricFLabel,
      val: `${Math.round(STATION_CANONICAL_METRICS.epoch1979IGRF14.fTotalNT).toLocaleString('en-US')} nT`,
      sub: h.metricFSub,
    },
    {
      label: h.metricDipLabel,
      val: `${Math.round(STATION_CANONICAL_METRICS.epoch1994IGRF14.fTotalNT).toLocaleString('en-US')} nT`,
      sub: h.metricDipSub,
    },
    {
      label: h.metricBandLabel,
      val: '17.4–19.8 MHz',
      sub: h.metricBandSub,
    },
    {
      label: h.metricCatalogLabel,
      val: STATION_CANONICAL_METRICS.operatingSpan,
      sub: h.metricCatalogSub,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-cabinet-blackout text-bone-lettering font-mono">
      <SiteNav />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-12">
        {/* HERO SECTION WITH LIMESTONE RIDGE & ANTENNA HORIZON ARTWORK */}
        <section className="relative overflow-hidden py-4 md:py-6 pb-8 border-b border-cabinet-ridge/60">
          <img
            src="/graphics/station-07-atmosphere.svg"
            alt=""
            width={1440}
            height={760}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-18 select-none"
          />
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-cabinet-recessed/90 border border-cabinet-ridge text-xs text-bone-muted">
                <span className="w-2 h-2 rounded-full bg-recording-ink shrink-0" aria-hidden="true" />
                <span>{h.statusBadge}</span>
              </div>

              <h1 className="text-3xl md:text-5xl font-bold font-sans tracking-tight text-bone-lettering uppercase leading-tight text-balance">
                {h.heroTitle}
              </h1>

              <p className="text-sm md:text-base text-dial-warm leading-relaxed max-w-xl text-pretty">
                {h.heroLead}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/archive"
                  className="min-h-[44px] inline-flex items-center px-5 py-2.5 rounded-[2px] font-bold text-xs uppercase bg-bone-lettering border-2 border-bone-lettering text-cabinet-blackout hover:bg-tuning-phosphor hover:border-tuning-phosphor transition-colors"
                >
                  {h.ctaArchive}
                </Link>
                <Link
                  href="/research"
                  className="min-h-[44px] inline-flex items-center px-5 py-2.5 rounded-[2px] font-bold text-xs uppercase bg-cabinet-recessed border border-cabinet-ridge text-bone-muted hover:text-tuning-phosphor hover:border-tuning-phosphor transition-colors"
                >
                  {h.ctaLab}
                </Link>
              </div>

              {/* Balanced Hero Watch Baseline Strip */}
              <div className="pt-3 grid grid-cols-3 gap-2.5 border-t border-cabinet-ridge/60 text-xs">
                <div>
                  <div className="text-xs text-bone-muted uppercase">STATION 07</div>
                  <div className="font-bold text-bone-lettering mt-0.5">51.40°N, 2.10°W</div>
                </div>
                <div>
                  <div className="text-xs text-bone-muted uppercase">IGRF-14</div>
                  <div className="font-bold text-tuning-phosphor mt-0.5">48,034 nT</div>
                </div>
                <div>
                  <div className="text-xs text-bone-muted uppercase">{dict.notFound.receiver.freqDialLabel}</div>
                  <div className="font-bold text-recording-ink mt-0.5">17.4–19.8 MHz</div>
                </div>
              </div>
            </div>

            {/* 3D Magnetosphere Lab Prominence (~465px Hero Stage) */}
            <div className="lg:col-span-7">
              <GeoGlobe mode="preview" compact showInspector={false} className="w-full" />
            </div>
          </div>
        </section>

        {/* CONTINUOUS OBSERVATORY CALIBRATION LEDGER (Avoids 4 Equal KPI Box Clutter) */}
        <section
          aria-label="Observatory baseline ledger"
          className="bg-[#0e0609] border border-cabinet-ridge rounded-sm grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-cabinet-ridge/60"
        >
          {metrics.map((metric, i) => (
            <div key={i} className="p-4 space-y-1">
              <div className="text-xs text-bone-muted uppercase tracking-wider">{metric.label}</div>
              <div className="text-xl md:text-2xl font-bold text-bone-lettering">
                {metric.val}
              </div>
              <div className="text-xs text-tuning-phosphor">{metric.sub}</div>
            </div>
          ))}
        </section>

        {/* FEATURED ARCHIVE RECORD */}
        <section className="p-6 bg-cabinet-surface border-2 border-cabinet-ridge rounded-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cabinet-ridge/60 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-recording-ink" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-widest text-recording-ink">
                {h.featuredHeading}
              </span>
            </div>
            <span className="text-xs text-bone-muted">{featuredRecord.accession}</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold font-sans text-bone-lettering text-balance">
              <Link href={`/archive/${featuredRecord.slug}`} className="hover:underline">
                {featuredRecord.title}
              </Link>
            </h2>
            <div className="flex flex-wrap gap-4 text-xs text-bone-muted">
              <span>
                {h.featuredDate}: <strong className="text-bone-lettering">{featuredRecord.date}</strong>
              </span>
              <span>
                {h.featuredClass}:{' '}
                <strong className="text-recording-ink">{localizeClass(featuredRecord.classification)}</strong>
              </span>
              <span>
                {h.featuredObserver}:{' '}
                <strong className="text-bone-lettering">{featuredRecord.technicianName}</strong>
              </span>
            </div>
            <p className="text-sm text-dial-warm leading-relaxed pt-1">{featuredRecord.summary}</p>
          </div>

          <div className="pt-2">
            <Link
              href={`/archive/${featuredRecord.slug}`}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-bold text-tuning-phosphor hover:underline"
            >
              <span>{h.featuredLink}</span>
            </Link>
          </div>
        </section>

        {/* LATEST FIELD NOTES */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-cabinet-ridge/60 pb-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-bone-lettering">
              {h.dispatchesHeading}
            </h3>
            <Link href="/field-notes" className="text-xs text-bone-muted hover:text-tuning-phosphor">
              {h.dispatchesAll}
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentNotes.map((note) => (
              <div
                key={note.slug}
                className="p-4 bg-cabinet-surface border border-cabinet-ridge rounded-sm flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-bone-muted">
                    <span>{note.date}</span>
                    <span className="text-tuning-phosphor font-bold">{localizeNoteType(note.type)}</span>
                  </div>
                  <h4 className="text-base font-bold font-sans text-bone-lettering hover:underline text-balance">
                    <Link href={`/field-notes/${note.slug}`}>{note.title}</Link>
                  </h4>
                  <p className="text-sm text-dial-warm line-clamp-3 leading-relaxed">
                    {note.excerpt}
                  </p>
                </div>

                <div className="pt-2 border-t border-cabinet-ridge/50 flex items-center justify-between text-xs">
                  <span className="text-bone-muted truncate max-w-[60%]">{note.author}</span>
                  <Link
                    href={`/field-notes/${note.slug}`}
                    className="min-h-[44px] inline-flex items-center text-tuning-phosphor font-bold hover:underline"
                  >
                    {h.readLog}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 404 LAST TRANSMISSION LAUNCHPAD */}
        <section className="p-4 bg-cabinet-recessed border border-recording-ink/70 rounded-sm flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <div className="text-sm text-bone-lettering font-bold">{h.launchpadTitle}</div>
            <p className="text-bone-muted text-xs max-w-[66ch]">{h.launchpadBody}</p>
          </div>
          <Link
            href="/meridian-missing-record"
            className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-[2px] bg-[#2a1216] border border-recording-ink text-bone-lettering font-bold text-xs hover:bg-recording-ink hover:text-cabinet-blackout transition-colors"
          >
            {h.launchpadCta}
          </Link>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
