import React from 'react';
import { FieldNotesView } from '@/components/views/FieldNotesView';

export const metadata = {
  title: 'Field Notes & Operator Logs — MERIDIAN',
  description: 'First-hand logs, incident reports, and maintenance records from Station 07 observers.',
};

export default function FieldNotesPage() {
  return <FieldNotesView />;
}
