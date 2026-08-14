/**
 * Runtime contract validation error (local data does not satisfy the frozen
 * contract). Distinct from {@link ContractError}, which maps a remote
 * ErrorEnvelope returned by the server.
 */
export interface SchemaValidationIssue {
  /** JSON-pointer-ish instance path reported by Ajv ("" for the root). */
  path: string;
  keyword: string;
  message: string;
  params: Record<string, unknown>;
}

export class ContractValidationError extends Error {
  readonly schemaTitle: string;
  readonly issues: SchemaValidationIssue[];

  constructor(schemaTitle: string, issues: SchemaValidationIssue[]) {
    const first = issues[0];
    super(
      `Contract validation failed for schema "${schemaTitle}"` +
        (first ? `: ${first.path || "/"} ${first.message}` : ""),
    );
    this.name = "ContractValidationError";
    this.schemaTitle = schemaTitle;
    this.issues = issues;
  }
}

/**
 * Error mapped from a frozen ErrorEnvelope returned by the API (any non-2xx
 * response, or a terminal `failed` stream event).
 */
export class ContractError extends Error {
  readonly code: string;
  readonly retryable: boolean;
  readonly details: unknown[];
  readonly requestId?: string;
  readonly httpStatus?: number;
  /** Last partial snapshot received before a terminal `failed` stream event. */
  readonly partial?: unknown;

  constructor(init: {
    code: string;
    message: string;
    retryable?: boolean;
    details?: unknown[];
    requestId?: string;
    httpStatus?: number;
    partial?: unknown;
  }) {
    super(init.message);
    this.name = "ContractError";
    this.code = init.code;
    this.retryable = init.retryable ?? false;
    this.details = init.details ?? [];
    if (init.requestId !== undefined) this.requestId = init.requestId;
    if (init.httpStatus !== undefined) this.httpStatus = init.httpStatus;
    if (init.partial !== undefined) this.partial = init.partial;
  }
}
