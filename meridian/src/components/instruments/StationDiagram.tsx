'use client';

import React from 'react';
import { useLocale } from '@/contexts/LocaleContext';

export function StationDiagram() {
  const { dict } = useLocale();
  const sd = dict.micrositeUi.stationDiagram;

  return (
    <section className="p-5 bg-cabinet-surface border border-cabinet-ridge rounded-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cabinet-ridge/60 pb-2">
        <span className="text-xs font-bold text-bone-lettering tracking-wide">
          {sd.title}
        </span>
        <span className="text-xs text-bone-muted">{sd.cableNote}</span>
      </div>

      <div className="bg-[#090406] pt-2">
        <svg viewBox="0 0 800 300" className="w-full h-auto block" role="img" aria-label={sd.ariaLabel}>
          <line x1="20" y1="68" x2="780" y2="68" stroke="#4b3238" strokeWidth="1.5" strokeDasharray="6 4" />
          <text x="30" y="58" fill="#d4c3b3" fontFamily="monospace" fontSize="12">
            51.40°N, 2.10°W · WILTSHIRE RIDGE (FICTIONAL)
          </text>

          <line x1="150" y1="22" x2="150" y2="68" stroke="#f1e6d6" strokeWidth="2" />
          <circle cx="150" cy="20" r="6" fill="#12090c" stroke="#ff5c61" strokeWidth="2" />
          <text x="166" y="25" fill="#f1e6d6" fontFamily="monospace" fontSize="12">
            {sd.antennaLabel}
          </text>

          <rect x="280" y="96" width="460" height="106" fill="#150a0e" stroke="#9dff7a" strokeWidth="1.5" />
          <text x="296" y="116" fill="#9dff7a" fontFamily="monospace" fontSize="12" fontWeight="bold">
            {sd.receiverLabel} (-8.0M)
          </text>

          <rect x="296" y="132" width="136" height="54" fill="#1e1015" stroke="#f1e6d6" strokeWidth="1" />
          <text x="364" y="156" textAnchor="middle" fill="#f1e6d6" fontFamily="monospace" fontSize="11">
            {sd.variometerLabel.slice(0, 16)}
          </text>
          <text x="364" y="174" textAnchor="middle" fill="#d4c3b3" fontFamily="monospace" fontSize="11">
            H / D / Z COILS
          </text>

          <rect x="444" y="132" width="142" height="54" fill="#1e1015" stroke="#ff5c61" strokeWidth="1" />
          <text x="515" y="156" textAnchor="middle" fill="#ff5c61" fontFamily="monospace" fontSize="11">
            RECEIVER R-07A
          </text>
          <text x="515" y="174" textAnchor="middle" fill="#d4c3b3" fontFamily="monospace" fontSize="11">
            17.4–19.8 MHz
          </text>

          <rect x="598" y="132" width="130" height="54" fill="#1e1015" stroke="#9dff7a" strokeWidth="1" />
          <text x="663" y="156" textAnchor="middle" fill="#9dff7a" fontFamily="monospace" fontSize="11">
            {sd.archiveVaultLabel.slice(0, 15)}
          </text>
          <text x="663" y="174" textAnchor="middle" fill="#d4c3b3" fontFamily="monospace" fontSize="11">
            MRO-07
          </text>

          <polyline points="150,68 150,159 296,159" fill="none" stroke="#ff5c61" strokeWidth="1.5" />

          <rect x="138" y="68" width="24" height="210" fill="#12090c" stroke="#4b3238" strokeWidth="1" />
          <line x1="150" y1="159" x2="150" y2="262" stroke="#ff5c61" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="150" cy="264" r="7" fill="#3b1218" stroke="#ff5c61" strokeWidth="1.5" />
          <text x="172" y="268" fill="#ff5c61" fontFamily="monospace" fontSize="12">
            BOREHOLE SONDE #3 (-240M)
          </text>
        </svg>
      </div>
    </section>
  );
}
