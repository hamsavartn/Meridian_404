import React from 'react';
import { notFound } from 'next/navigation';
import { FIELD_NOTES } from '@/data/field-notes';
import { ARCHIVE_RECORDS } from '@/data/archive-records';
import { FieldNoteDetailView } from '@/components/views/FieldNoteDetailView';

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Reject uncataloged slugs at the routing boundary so full HTTP 404 HTML renders cleanly
export const dynamicParams = false;

export async function generateStaticParams() {
  return FIELD_NOTES.map((note) => ({
    slug: note.slug,
  }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const note = FIELD_NOTES.find((n) => n.slug === slug);
  if (!note) return { title: 'Field Note Not Found — MERIDIAN' };

  return {
    title: `${note.title} — MERIDIAN Field Notes`,
    description: note.excerpt,
  };
}

export default async function FieldNoteDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const note = FIELD_NOTES.find((n) => n.slug === slug);

  // Containment Gate: unknown field-note slugs MUST return server-side HTTP 404
  if (!note) {
    notFound();
  }

  const linkedArchive = note.relatedArchive
    ? ARCHIVE_RECORDS.find((r) => r.slug === note.relatedArchive)
    : undefined;

  return <FieldNoteDetailView note={note} linkedArchive={linkedArchive} />;
}
