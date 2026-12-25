'use client';

import { useEffect } from 'react';

/**
 * Wakes the API (Cloud Run) and the database (Neon) while the visitor reads the
 * landing page, so the first real request after a quiet period isn't slow.
 * Fire and forget: renders nothing, ignores errors.
 */
export function ApiWarmup() {
  useEffect(() => {
    void fetch('/api/health', { cache: 'no-store' }).catch(() => undefined);
  }, []);
  return null;
}
