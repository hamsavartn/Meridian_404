import React from 'react';
import { notFound } from 'next/navigation';
import { ARCHIVE_RECORDS } from '@/data/archive-records';
import { ArchiveRecordDetailView } from '@/components/views/ArchiveRecordDetailView';

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Reject uncataloged slugs at the routing boundary so full HTTP 404 HTML renders cleanly
export const dynamicParams = false;

export async function generateStaticParams() {
  return ARCHIVE_RECORDS.map((rec) => ({
    slug: rec.slug,
  }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const record = ARCHIVE_RECORDS.find((r) => r.slug === slug);
  if (!record) return { title: 'Record Not Found — MERIDIAN' };

  return {
    title: `${record.accession}: ${record.title} — MERIDIAN`,
    description: record.summary,
  };
}

export default async function ArchiveRecordPage({ params }: PageProps) {
  const { slug } = await params;
  const record = ARCHIVE_RECORDS.find((r) => r.slug === slug);

  // Containment Gate 1: Unknown dynamic slugs MUST trigger server-side notFound() (HTTP 404)
  if (!record) {
    notFound();
  }

  const related = ARCHIVE_RECORDS.filter((r) => record.relatedSlugs?.includes(r.slug));

  return <ArchiveRecordDetailView record={record} related={related} />;
}
