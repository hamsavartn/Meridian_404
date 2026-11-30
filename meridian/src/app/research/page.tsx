import React from 'react';
import { ResearchView } from '@/components/views/ResearchView';

export const metadata = {
  title: 'Geomagnetic Research & IGRF-14 Lab — MERIDIAN',
  description:
    'NOAA IGRF-14 Degree-10 geomagnetic spherical harmonics, RK4 field lines, Shue (1998) magnetopause, and Boris pusher laboratory.',
};

export default function ResearchPage() {
  return <ResearchView />;
}
