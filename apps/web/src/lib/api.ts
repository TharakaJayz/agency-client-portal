import { createApiClient } from '@agency/api-client';

/**
 * The API client for the whole web app.
 *
 * - In the browser, requests go to this app's own origin (`/api/...`) and the
 *   rewrite in next.config.ts forwards them to the API, so cookies stay first-party.
 * - On the server (server components, route handlers) there is no origin, so we call
 *   the API directly at API_URL.
 *
 * The 401 → refresh → retry wrapper is added with sign-in (T23).
 */
const baseUrl =
  typeof window === 'undefined' ? (process.env.API_URL ?? 'http://localhost:4000') : '';

export const api = createApiClient({ baseUrl });
