'use client';

import React from 'react';
import Link from 'next/link';
import { SiteNav } from '@/components/nav/SiteNav';
import { SiteFooter } from '@/components/nav/SiteFooter';
import { StationDiagram } from '@/components/instruments/StationDiagram';
import { OBSERVATORY_TIMELINE } from '@/data/observatory-timeline';
import { useLocale } from '@/contexts/LocaleContext';

export function ObservatoryView() {
  const { dict } = useLocale();
  const obs = dict.observatory;
  const obsExtras = dict.micrositeUi.observatoryExtras;
  const instruments = obsExtras.instruments;

  return (
    <div className="min-h-screen flex flex-col bg-cabinet-blackout text-bone-lettering font-mono">
      <SiteNav />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-10">
        <div className="space-y-2 border-b border-cabinet-ridge/60 pb-4">
          <div className="text-xs text-tuning-phosphor font-bold tracking-widest">
            {obs.kicker}
          </div>
          <h1 className="text-3xl md:text-4xl font-bold font-sans text-bone-lettering uppercase">
            {obs.title}
          </h1>
          <p className="text-xs text-bone-muted">{obs.coordsLine}</p>
        </div>

        <section className="p-6 bg-cabinet-surface border border-cabinet-ridge rounded-sm space-y-4">
          <h2 className="text-lg font-bold font-sans text-bone-lettering uppercase tracking-wide text-balance">
            {obs.facilityHeading}
          </h2>
          <div className="text-sm text-dial-warm leading-relaxed space-y-3 max-w-[70ch] text-pretty">
            <p>{obs.facilityP1}</p>
            <p>{obs.facilityP2}</p>
          </div>
        </section>

        {/* Cross-Section Technical Diagram */}
        <StationDiagram />

        {/* Original Superheterodyne & RDF Engineering Schematic */}
        <section className="p-5 bg-cabinet-surface border border-cabinet-ridge rounded-sm space-y-3">
          <h2 className="text-xs font-bold text-bone-lettering uppercase tracking-wider">
            {obsExtras.rfSchematicTitle}
          </h2>
          <img
            src="/graphics/rf-superhet-schematic.svg"
            alt={obsExtras.rfSchematicTitle}
            width={960}
            height={320}
            className="w-full h-auto block rounded-[2px] border border-cabinet-ridge/60"
          />
        </section>

        {/* Timeline */}
        <section className="space-y-5">
          <h2 className="text-lg font-bold font-sans text-bone-lettering uppercase tracking-wide border-b border-cabinet-ridge/60 pb-2 text-balance">
            {obs.timelineHeading}
          </h2>

          <div className="space-y-3">
            {OBSERVATORY_TIMELINE.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 bg-cabinet-surface border border-cabinet-ridge rounded-sm items-center"
              >
                <div className="md:col-span-2 text-sm font-bold text-tuning-phosphor">
                  [{item.year}]
                </div>
                <div className="md:col-span-4 font-bold text-sm text-bone-lettering">
                  {item.title}
                </div>
                <div className="md:col-span-4 text-xs sm:text-sm text-dial-warm leading-relaxed">
                  {item.desc}
                </div>
                <div className="md:col-span-2 md:text-right">
                  <Link
                    href={item.href}
                    className="min-h-[44px] inline-flex items-center text-xs font-bold text-tuning-phosphor hover:underline"
                  >
                    {obs.recordLink}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Instrumentation */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold font-sans text-bone-lettering uppercase tracking-wide border-b border-cabinet-ridge/60 pb-2 text-balance">
            {obs.instrumentsHeading}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {instruments.map((inst, i) => (
              <div
                key={i}
                className="p-4 bg-cabinet-surface border border-cabinet-ridge rounded-sm space-y-2"
              >
                <div className="text-sm font-bold text-bone-lettering">{inst.title}</div>
                <div className="text-xs text-tuning-phosphor font-mono">{inst.model}</div>
                <p className="text-sm text-dial-warm leading-relaxed">{inst.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Personnel */}
        <section className="p-6 bg-cabinet-surface border border-cabinet-ridge rounded-sm space-y-4">
          <h2 className="text-lg font-bold font-sans text-bone-lettering uppercase tracking-wide text-balance">
            {obs.personnelHeading}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="space-y-1.5">
              <div className="font-bold text-bone-lettering">Dr. Arthur Birkenfeld</div>
              <div className="text-xs text-bone-muted">Director of Surveys (1979–1986)</div>
              <p className="text-sm text-dial-warm">
                Established the 1979 commissioning IGRF-14 baseline constants and authored the Founding Memorandum.
              </p>
              <Link
                href="/field-notes/founding-memorandum-1979"
                className="min-h-[44px] inline-flex items-center text-xs text-tuning-phosphor hover:underline"
              >
                READ MEMO →
              </Link>
            </div>
            <div className="space-y-1.5">
              <div className="font-bold text-bone-lettering">C. Lorne</div>
              <div className="text-xs text-bone-muted">Senior Night Observer (1988–1993)</div>
              <p className="text-sm text-dial-warm">
                Logged the March 1992 coil resonance event and documented shortwave carrier drift in Bay 07-A.
              </p>
              <Link
                href="/field-notes/night-watch-march-1992"
                className="min-h-[44px] inline-flex items-center text-xs text-tuning-phosphor hover:underline"
              >
                READ INCIDENT LOG →
              </Link>
            </div>
            <div className="space-y-1.5">
              <div className="font-bold text-bone-lettering">J. Whitmore</div>
              <div className="text-xs text-bone-muted">Console Operator (1990–1994)</div>
              <p className="text-sm text-dial-warm">
                Maintained the conservation-watch log and recorded the last vernier coordinates before seal-down.
              </p>
              <Link
                href="/field-notes/final-log-station-closing"
                className="min-h-[44px] inline-flex items-center text-xs text-tuning-phosphor hover:underline"
              >
                READ FINAL LOG →
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
