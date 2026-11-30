'use client';

import React from 'react';
import { SiteNav } from '@/components/nav/SiteNav';
import { SiteFooter } from '@/components/nav/SiteFooter';
import { GeoGlobe } from '@/components/three/GeoGlobe';
import { TelemetryChart } from '@/components/charts/TelemetryChart';
import { STATION_CANONICAL_METRICS } from '@/data/station-constants';
import { useLocale } from '@/contexts/LocaleContext';

export function ResearchView() {
  const { dict } = useLocale();
  const r = dict.research;
  const rx = dict.micrositeUi.researchExtras;
  const tracks = rx.tracks;

  return (
    <div className="min-h-screen flex flex-col bg-cabinet-blackout text-bone-lettering font-mono">
      <SiteNav />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-10">
        {/* Header */}
        <div className="space-y-2 border-b border-cabinet-ridge/60 pb-4">
          <div className="text-xs text-tuning-phosphor font-bold tracking-widest">
            {r.kicker}
          </div>
          <h1 className="text-3xl md:text-4xl font-bold font-sans text-bone-lettering uppercase">
            {r.title}
          </h1>
          <p className="text-xs text-bone-muted">{r.subline}</p>
        </div>

        {/* Full-Width IGRF-14 Magnetosphere Laboratory */}
        <section className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-2">
              <div className="inline-block px-2.5 py-0.5 rounded bg-cabinet-recessed border border-tuning-phosphor/60 text-xs text-tuning-phosphor font-bold">
                {r.labBadge}
              </div>
              <h2 className="text-xl md:text-2xl font-bold font-sans text-bone-lettering uppercase text-balance">
                {r.labTitle}
              </h2>
              <p className="text-sm text-dial-warm leading-relaxed max-w-[70ch] text-pretty">
                {r.labLead}
              </p>
            </div>

            <div className="lg:col-span-5 p-4 bg-cabinet-recessed border border-cabinet-ridge rounded-[2px] text-xs space-y-1.5 text-bone-muted">
              <div className="text-xs font-bold text-tuning-phosphor uppercase tracking-wider pb-1 border-b border-cabinet-ridge/50">
                {rx.telemetryMetricsHeading}
              </div>
              <div>BGS HARTLAND (HAD, 1994): F = 47,921.5 nT · I = 66.34° · D = -5.92°</div>
              <div>BGS LERWICK (LER, 1994): F = 50,188.0 nT · I = 72.85° · D = -6.78°</div>
              <div>
                MRO-07 (1979.0 IGRF-14):{' '}
                <span className="text-tuning-phosphor font-bold">
                  F = {STATION_CANONICAL_METRICS.epoch1979IGRF14.fTotalNT.toLocaleString('en-US')} nT
                </span>{' '}
                (H = 18,904.9 · Z = 43,914.9)
              </div>
              <div>
                MRO-07 (1994.0 IGRF-14):{' '}
                <span className="text-bone-lettering font-bold">
                  F = {STATION_CANONICAL_METRICS.epoch1994IGRF14.fTotalNT.toLocaleString('en-US')} nT
                </span>{' '}
                · D = -4.99° · I = 66.68°
              </div>
            </div>
          </div>

          <GeoGlobe mode="lab" className="w-full" />
        </section>

        {/* Interactive Historical Waveform Comparison Plot */}
        <TelemetryChart />

        {/* Core Research Disciplines */}
        <section className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-bone-muted border-b border-cabinet-ridge/60 pb-2">
            {r.tracksHeading}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {tracks.map((disc, idx) => (
              <div
                key={idx}
                className="p-5 bg-cabinet-surface border border-cabinet-ridge rounded-sm space-y-3"
              >
                <div className="space-y-1">
                  <h4 className="text-sm font-bold font-sans text-bone-lettering">{disc.title}</h4>
                  <div className="text-xs text-tuning-phosphor">{disc.subtitle}</div>
                </div>
                <p className="text-sm text-dial-warm leading-relaxed text-pretty">{disc.body}</p>
                <div className="pt-2 border-t border-cabinet-ridge/50 text-xs font-bold text-recording-ink">
                  {disc.stat}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Scientific Disclosure */}
        <section className="p-4 bg-cabinet-recessed border border-cabinet-ridge rounded-sm text-xs text-bone-muted space-y-1.5">
          <div className="font-bold text-bone-lettering uppercase">{r.disclosureTitle}</div>
          <p className="text-sm text-bone-muted max-w-[72ch] leading-relaxed">{r.disclosureBody}</p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
