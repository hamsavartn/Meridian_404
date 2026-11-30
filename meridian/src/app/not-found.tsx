import React from 'react';
import { MeridianStation } from '@/components/receiver/MeridianStation';

/**
 * Root 404 boundary: synchronous FILE 04-A Listening Station shell guaranteeing
 * real HTTP 404 document headers without streaming soft-404 risk.
 */
export default function NotFound() {
  return <MeridianStation />;
}
