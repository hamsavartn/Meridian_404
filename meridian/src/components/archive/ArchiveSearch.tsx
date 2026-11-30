'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import type { ArchiveRecordContent } from '@/data/archive-records';
import { useLocale } from '@/contexts/LocaleContext';

interface ArchiveSearchProps {
  initialRecords: ArchiveRecordContent[];
}

type SortOption = 'date-desc' | 'date-asc' | 'anomaly-desc';

export function ArchiveSearch({ initialRecords }: ArchiveSearchProps) {
  const { dict } = useLocale();
  const a = dict.archive;
  const ax = dict.micrositeUi.archiveExtras;

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedClassification, setSelectedClassification] = useState<string>('ALL');
  const [selectedEra, setSelectedEra] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');

  const filtered = useMemo(() => {
    return initialRecords
      .filter((rec) => {
        const q = query.toLowerCase();
        const matchesQuery =
          query === '' ||
          rec.title.toLowerCase().includes(q) ||
          rec.summary.toLowerCase().includes(q) ||
          rec.accession.toLowerCase().includes(q) ||
          rec.technicianName.toLowerCase().includes(q);

        const matchesCat =
          selectedCategory === 'ALL' || rec.category === selectedCategory;

        const matchesClass =
          selectedClassification === 'ALL' || rec.classification === selectedClassification;

        const matchesEra =
          selectedEra === 'ALL' ||
          (selectedEra === '1979-1985' && rec.year <= 1985) ||
          (selectedEra === '1986-1990' && rec.year >= 1986 && rec.year <= 1990) ||
          (selectedEra === '1991-1994' && rec.year >= 1991);

        return matchesQuery && matchesCat && matchesClass && matchesEra;
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') return b.year - a.year;
        if (sortBy === 'date-asc') return a.year - b.year;
        if (sortBy === 'anomaly-desc') {
          return parseFloat(b.anomalyIndex || '0') - parseFloat(a.anomalyIndex || '0');
        }
        return 0;
      });
  }, [initialRecords, query, selectedCategory, selectedClassification, selectedEra, sortBy]);

  return (
    <div className="space-y-6">
      <div className="p-4 bg-cabinet-surface border border-cabinet-ridge rounded-sm space-y-4">
        <div>
          <label htmlFor="archive-search" className="block text-xs uppercase font-bold text-bone-lettering mb-1.5">
            {a.searchLabel}
          </label>
          <input
            id="archive-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={a.searchPlaceholder}
            className="w-full min-h-[44px] bg-[#0c0508] border border-cabinet-ridge rounded px-3 py-2 text-bone-lettering placeholder:text-[#9c878d] text-xs focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label htmlFor="cat-filter" className="block text-xs uppercase text-bone-muted mb-1">
              {a.catLabel}
            </label>
            <select
              id="cat-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full min-h-[44px] bg-[#0c0508] border border-cabinet-ridge rounded px-2.5 py-1.5 text-bone-lettering text-xs"
            >
              <option value="ALL">{a.allOption}</option>
              <option value="GEOMAGNETIC_ANOMALY">{ax.catAnomaly}</option>
              <option value="BASELINE">{ax.catBaseline}</option>
              <option value="SOLAR_EVENT">{ax.catSolar}</option>
              <option value="FIELD_OBSERVATION">{ax.catObservation}</option>
              <option value="MAINTENANCE">{ax.catMaintenance}</option>
            </select>
          </div>

          <div>
            <label htmlFor="class-filter" className="block text-xs uppercase text-bone-muted mb-1">
              {a.classLabel}
            </label>
            <select
              id="class-filter"
              value={selectedClassification}
              onChange={(e) => setSelectedClassification(e.target.value)}
              className="w-full min-h-[44px] bg-[#0c0508] border border-cabinet-ridge rounded px-2.5 py-1.5 text-bone-lettering text-xs"
            >
              <option value="ALL">{a.allOption}</option>
              <option value="UNRESTRICTED">{ax.classUnrestricted}</option>
              <option value="RESTRICTED">{ax.classRestricted}</option>
              <option value="ARCHIVED">{ax.classArchived}</option>
            </select>
          </div>

          <div>
            <label htmlFor="era-filter" className="block text-xs uppercase text-bone-muted mb-1">
              {a.eraLabel}
            </label>
            <select
              id="era-filter"
              value={selectedEra}
              onChange={(e) => setSelectedEra(e.target.value)}
              className="w-full min-h-[44px] bg-[#0c0508] border border-cabinet-ridge rounded px-2.5 py-1.5 text-bone-lettering text-xs"
            >
              <option value="ALL">1979 – 1994 ({a.allOption})</option>
              <option value="1979-1985">1979 – 1985</option>
              <option value="1986-1990">1986 – 1990</option>
              <option value="1991-1994">1991 – 1994</option>
            </select>
          </div>

          <div>
            <label htmlFor="sort-order" className="block text-xs uppercase text-bone-muted mb-1">
              {a.sortLabel}
            </label>
            <select
              id="sort-order"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full min-h-[44px] bg-[#0c0508] border border-cabinet-ridge rounded px-2.5 py-1.5 text-bone-lettering text-xs"
            >
              <option value="date-desc">{a.sortNewest}</option>
              <option value="date-asc">{a.sortOldest}</option>
              <option value="anomaly-desc">{a.sortAnomaly}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-bone-muted px-1">
        <span>
          {a.matchingCount}: <strong className="text-bone-lettering">{filtered.length}</strong>
        </span>
        <span>STATION 07 · SIMULATED OBSERVATIONS</span>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-8 text-center bg-cabinet-surface border border-cabinet-ridge rounded-sm space-y-2">
            <div className="text-recording-ink font-bold text-sm">{ax.noMatchMessage}</div>
            <p className="text-xs text-bone-muted">{a.searchPlaceholder}</p>
          </div>
        ) : (
          filtered.map((record) => {
            const localizedClass =
              record.classification === 'RESTRICTED'
                ? ax.classRestricted
                : record.classification === 'ARCHIVED'
                  ? ax.classArchived
                  : ax.classUnrestricted;
            return (
            <div
              key={record.slug}
              className="p-4 bg-cabinet-surface border border-cabinet-ridge rounded-sm hover:border-bone-lettering transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 group"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-tuning-phosphor">{record.accession}</span>
                  <span className="text-bone-muted">·</span>
                  <span className="text-bone-muted">{record.date}</span>
                  <span className="text-bone-muted">·</span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-bold text-xs ${
                      record.classification === 'RESTRICTED'
                        ? 'bg-[#2a1014] text-recording-ink border border-recording-ink/50'
                        : 'bg-[#122616] text-tuning-phosphor border border-tuning-phosphor/40'
                    }`}
                  >
                    {localizedClass}
                  </span>
                </div>

                <h2 className="text-sm md:text-base font-bold font-sans text-bone-lettering group-hover:text-tuning-phosphor transition-colors">
                  <Link href={`/archive/${record.slug}`}>{record.title}</Link>
                </h2>

                <p className="text-sm text-dial-warm line-clamp-2 leading-relaxed max-w-[70ch]">
                  {record.summary}
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs whitespace-nowrap self-end md:self-center">
                <div className="text-right hidden sm:block">
                  <div className="text-xs text-bone-muted">{dict.micrositeUi.slugPages.accessionLabel}</div>
                  <div className="text-xs font-bold text-recording-ink">{record.anomalyIndex} / 10</div>
                </div>

                <Link
                  href={`/archive/${record.slug}`}
                  className="min-h-[44px] inline-flex items-center px-3.5 py-1.5 rounded-[2px] bg-[#0e0609] border border-cabinet-ridge text-bone-lettering text-xs font-bold hover:border-tuning-phosphor hover:text-tuning-phosphor transition-colors"
                >
                  {a.readEntry}
                </Link>
              </div>
            </div>
            );
          })
        )}
      </div>
    </div>
  );
}
