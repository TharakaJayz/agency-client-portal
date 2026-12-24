/**
 * Machine-readable error codes (docs/design/06-api/api-contract.md, "Error format").
 * The frontend switches on these, so never rename one without updating the web app.
 */
export const ErrorCode = {
  // 400 / 422
  BAD_REQUEST: 'BAD_REQUEST',
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  FILE_TYPE_NOT_ALLOWED: 'FILE_TYPE_NOT_ALLOWED',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  UPLOAD_NOT_FOUND: 'UPLOAD_NOT_FOUND',
  // 401
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  // 403
  FORBIDDEN: 'FORBIDDEN',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  NO_WORKSPACE: 'NO_WORKSPACE',
  PLAN_LIMIT_REACHED: 'PLAN_LIMIT_REACHED',
  DEMO_MODE: 'DEMO_MODE',
  // 404 (also used for other tenants' data, ADR-004)
  NOT_FOUND: 'NOT_FOUND',
  // 409
  CONFLICT: 'CONFLICT',
  EMAIL_TAKEN: 'EMAIL_TAKEN',
  ALREADY_MEMBER: 'ALREADY_MEMBER',
  ALREADY_INVITED: 'ALREADY_INVITED',
  NAME_TAKEN: 'NAME_TAKEN',
  HAS_PROJECTS: 'HAS_PROJECTS',
  PROJECT_ARCHIVED: 'PROJECT_ARCHIVED',
  NOT_PENDING: 'NOT_PENDING',
  ALREADY_PRO: 'ALREADY_PRO',
  // 410
  TOKEN_INVALID: 'TOKEN_INVALID',
  // 429
  RATE_LIMITED: 'RATE_LIMITED',
  // 500
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

/** The body of every error response. */
export interface ApiError {
  statusCode: number;
  code: ErrorCode;
  message: string;
  details?: Record<string, unknown>;
}
