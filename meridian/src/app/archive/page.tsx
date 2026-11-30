import React from 'react';
import { ArchiveView } from '@/components/views/ArchiveView';

export const metadata = {
  title: 'Signal & Observation Archive — MERIDIAN',
  description:
    'Searchable directory of Station 07 geomagnetic observations and receiver interceptions (1979–1994).',
};

export default function ArchivePage() {
  return <ArchiveView />;
}
