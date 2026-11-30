import React from 'react';
import { ObservatoryView } from '@/components/views/ObservatoryView';

export const metadata = {
  title: 'Observatory Facility & History — MERIDIAN',
  description: 'History, technical instrumentation, and operational timeline of Station 07.',
};

export default function ObservatoryPage() {
  return <ObservatoryView />;
}
