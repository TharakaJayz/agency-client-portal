import createClient from 'openapi-fetch';
import type { Client, ClientOptions } from 'openapi-fetch';

import type { components, paths } from './schema.js';

export type { components, paths };

/** The standard error body every API error uses (see the API contract). */
export interface ApiError {
  statusCode: number;
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export type ApiClient = Client<paths>;

/**
 * Creates a typed client. Paths and bodies are checked against the API's OpenAPI
 * document, e.g. `await api.GET('/api/health')`.
 *
 * `credentials: 'include'` sends the httpOnly auth cookies with every request.
 */
export function createApiClient(options: ClientOptions = {}): ApiClient {
  return createClient<paths>({ credentials: 'include', ...options });
}
