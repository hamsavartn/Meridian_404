// ============================================================
// MERIDIAN — Tokenizer & Weighted Way-Back Route Suggestion Engine
// Suggests ONLY verified HTTP 200 Next.js App Router pages.
// ============================================================

import type { RouteSuggestion } from '@/types/meridian';

interface KnownRouteSpec {
  href: string;
  label: string;
  description: string;
  exactSlugs: string[];
  keywords: string[];
}

export const KNOWN_ROUTES: readonly KnownRouteSpec[] = [
  {
    href: '/',
    label: 'Station 07 Index',
    description: 'Return to MERIDIAN Listening Station 07 home and signal monitor.',
    exactSlugs: ['home', 'index', 'main', 'root', 'start', 'portal'],
    keywords: ['meridian', 'status', 'overview', 'landing'],
  },
  {
    href: '/archive',
    label: 'Signal & Field Catalog',
    description: 'Search Station 07 cataloged observations and anomalies (1979–1994).',
    exactSlugs: ['archive', 'records', 'catalog'],
    keywords: ['record', 'field', 'data', 'sector', 'log', 'file', 'files', 'scan', 'frequency', 'carrier', 'accession', 'magnetogram'],
  },
  {
    href: '/observatory',
    label: 'Station 07 Architecture & History',
    description: 'Listening vault specification, chronology, and receiver inventory.',
    exactSlugs: ['observatory', 'station', 'history'],
    keywords: ['about', 'info', 'information', 'facility', 'equipment', 'instrument', 'timeline', 'receiver', 'chronology', 'technician'],
  },
  {
    href: '/research',
    label: 'Magnetosphere Lab & Signals',
    description: 'Interactive dipole test-particle laboratory and normalized waveform study.',
    exactSlugs: ['research', 'science', 'magnetosphere', 'globe'],
    keywords: ['dipole', 'particle', 'physics', 'magnetometer', 'earth', 'flux', 'declination', 'inclination', 'solar', 'pulsation', 'geomagnetism'],
  },
  {
    href: '/field-notes',
    label: 'Operator Watch Logs',
    description: 'Night-watch logs and redacted operator transcripts.',
    exactSlugs: ['field-notes', 'notes', 'logs', 'dispatches'],
    keywords: ['note', 'diary', 'journal', 'incident', 'report', 'operator', 'memo', 'dispatch', 'watch', 'transmission', 'broadcast'],
  },
];

function tokenizePath(rawPath: string): string[] {
  let clean = rawPath;
  try {
    clean = decodeURIComponent(rawPath);
  } catch {
    /* preserve safely */
  }
  return clean
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}

/** Deterministic weighted ranking over tokenized missing URL segments with typo fallback. */
export function getSuggestion(slug: string): RouteSuggestion {
  const tokens = tokenizePath(slug);
  if (tokens.length === 0) {
    return {
      href: '/',
      label: KNOWN_ROUTES[0].label,
      description: KNOWN_ROUTES[0].description,
      confidence: 'FALLBACK',
      matchedTokens: [],
      reason: 'Empty path defaults directly to Station 07 Index (/).',
    };
  }

  let bestRoute = KNOWN_ROUTES[0];
  let bestScore = 0;
  let bestTokens: string[] = [];
  let typoUsed = false;

  for (const route of KNOWN_ROUTES) {
    let score = 0;
    const hits = new Set<string>();
    let routeTypo = false;

    for (const token of tokens) {
      if (route.exactSlugs.includes(token)) {
        score += 4;
        hits.add(token);
      } else if (route.keywords.includes(token)) {
        score += 2;
        hits.add(token);
      } else if (token.length >= 4) {
        const nearExact = route.exactSlugs.find((s) => levenshtein(token, s) <= 1);
        if (nearExact) {
          score += 2.5;
          hits.add(`${token}≈${nearExact}`);
          routeTypo = true;
        } else {
          const nearKw = route.keywords.find((kw) => kw.length >= 5 && levenshtein(token, kw) <= 1);
          if (nearKw) {
            score += 1;
            hits.add(`${token}≈${nearKw}`);
            routeTypo = true;
          }
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestRoute = route;
      bestTokens = Array.from(hits);
      typoUsed = routeTypo;
    }
  }

  if (bestScore < 1) {
    return {
      href: '/',
      label: KNOWN_ROUTES[0].label,
      description: KNOWN_ROUTES[0].description,
      confidence: 'FALLBACK',
      matchedTokens: [],
      reason: 'No verified route tokens matched cleanly; defaulting safely to Station 07 Index (/).',
    };
  }

  const confidence: RouteSuggestion['confidence'] =
    bestScore >= 4 && !typoUsed ? 'HIGH' : bestScore >= 2 ? 'MEDIUM' : 'LOW';

  return {
    href: bestRoute.href,
    label: bestRoute.label,
    description: bestRoute.description,
    confidence,
    matchedTokens: bestTokens,
    reason: `Matched [${bestTokens.slice(0, 3).join(', ')}] (${confidence} confidence) → ${bestRoute.label} (${bestRoute.href})`,
  };
}
