'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale } from '@/contexts/LocaleContext';

type DatasetId = 'baseline-1979' | 'storm-1989' | 'anomaly-1992';

interface DatasetSpec {
  id: DatasetId;
  label: string;
  accession: string;
  slug: string;
  unitRange: string;
  description: string;
  color: string;
  points: number[];
}

export function TelemetryChart() {
  const { dict } = useLocale();
  const tc = dict.micrositeUi.telemetryChart;
  const [activeId, setActiveId] = useState<DatasetId>('anomaly-1992');

  const datasets: DatasetSpec[] = [
    {
      id: 'baseline-1979',
      label: tc.series1979,
      accession: 'MRO-ARC-1979-01A',
      slug: 'station-07-baseline',
      unitRange: '47,798 – 47,824 nT (IGRF-14 1979.0)',
      description: dict.micrositeUi.observatoryExtras.instruments[0].desc,
      color: '#9dff7a',
      points: [50, 52, 51, 49, 48, 50, 53, 54, 52, 50, 49, 51, 52, 50, 49, 50],
    },
    {
      id: 'storm-1989',
      label: tc.series1989,
      accession: 'MRO-ARC-1989-07D',
      slug: 'solar-storm-1989',
      unitRange: '48,510 – 49,890 nT (Kp=9)',
      description: dict.micrositeUi.researchExtras.tracks[1].body,
      color: '#f1e6d6',
      points: [48, 62, 34, 88, 18, 92, 24, 79, 31, 84, 42, 68, 29, 73, 45, 58],
    },
    {
      id: 'anomaly-1992',
      label: tc.series1992,
      accession: 'MRO-ARC-1992-03B',
      slug: 'anomaly-1992-03',
      unitRange: '47,862 – 48,034 nT (IGRF-14 1994)',
      description: dict.micrositeUi.researchExtras.tracks[2].body,
      color: '#ff5c61',
      points: [58, 57, 58, 56, 57, 14, 85, 22, 74, 38, 54, 57, 58, 57, 58, 58],
    },
  ];

  const active = datasets.find((d) => d.id === activeId) ?? datasets[2];

  const width = 660;
  const height = 235;
  const padLeft = 56;
  const padRight = 24;
  const padTop = 28;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const coords = active.points.map((val, i) => {
    const x = padLeft + (i / (active.points.length - 1)) * innerW;
    const y = padTop + innerH - (val / 100) * innerH;
    return { x, y, val, idx: i };
  });

  const pathD = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  return (
    <section className="p-5 bg-cabinet-surface border-2 border-cabinet-ridge rounded-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cabinet-ridge/60 pb-3">
        <div>
          <div className="text-xs text-tuning-phosphor font-bold tracking-wide">
            {tc.subtitle}
          </div>
          <h3 className="text-base md:text-lg font-bold font-sans text-bone-lettering uppercase">
            {tc.heading}
          </h3>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label={tc.heading}>
          {datasets.map((ds) => {
            const isSelected = ds.id === activeId;
            return (
              <button
                key={ds.id}
                type="button"
                onClick={() => setActiveId(ds.id)}
                className={`min-h-[44px] px-3 py-1.5 rounded-[2px] text-xs font-bold border transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
                  isSelected
                    ? 'bg-bone-lettering text-cabinet-blackout border-bone-lettering'
                    : 'bg-[#0e0609] border-cabinet-ridge text-bone-muted hover:text-bone-lettering'
                }`}
                aria-pressed={isSelected}
              >
                {ds.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-[#090406] border-y border-cabinet-ridge/70 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label={`${tc.heading}: ${active.label}`}
        >
          {[
            { t: 0, label: '100%' },
            { t: 0.25, label: '75%' },
            { t: 0.5, label: '50%' },
            { t: 0.75, label: '25%' },
            { t: 1, label: '0%' },
          ].map(({ t, label }) => {
            const y = padTop + t * innerH;
            return (
              <g key={t}>
                <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#28151b" strokeWidth="1" />
                <text x={padLeft - 8} y={y + 4} textAnchor="end" fill="#d4c3b3" fontFamily="monospace" fontSize="11">
                  {label}
                </text>
              </g>
            );
          })}

          {coords.map((pt, i) => (
            <g key={i}>
              <line x1={pt.x} y1={padTop} x2={pt.x} y2={height - padBottom} stroke="#1d0e13" strokeWidth="1" />
              {i % 3 === 0 && (
                <text x={pt.x} y={height - 10} textAnchor="middle" fill="#d4c3b3" fontFamily="monospace" fontSize="11">
                  T+{pt.idx}
                </text>
              )}
            </g>
          ))}

          <path d={pathD} fill="none" stroke={active.color} strokeWidth="4" opacity="0.22" />
          <path d={pathD} fill="none" stroke={active.color} strokeWidth="2" />

          {coords.map((pt, i) => (
            <circle key={i} cx={pt.x} cy={pt.y} r="3" fill="#090406" stroke={active.color} strokeWidth="1.5" />
          ))}

          <text x={padLeft} y="16" fill="#d4c3b3" fontFamily="monospace" fontSize="11">
            NORMALIZED (0–100%) · {active.unitRange}
          </text>
          <text x={width - padRight} y="16" textAnchor="end" fill={active.color} fontFamily="monospace" fontSize="11">
            {active.accession}
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-sm text-dial-warm max-w-[65ch]">{active.description}</p>
        <Link
          href={`/archive/${active.slug}`}
          className="min-h-[44px] inline-flex items-center px-3 py-1.5 rounded-[2px] border border-tuning-phosphor/70 text-tuning-phosphor font-bold text-xs hover:bg-tuning-phosphor/10 whitespace-nowrap"
        >
          {tc.openSourceRecord}
        </Link>
      </div>
    </section>
  );
}
