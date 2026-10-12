import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CONTRACT_VERSION, ContractValidator } from "./contracts.js";

type ErrorDefinition = Readonly<{ httpStatus: number; retryable: boolean; message: string }>;

const catalogPath = resolve(import.meta.dirname, "../../../packages/contracts/errors/error-codes.v2.json");
const catalog = JSON.parse(readFileSync(catalogPath, "utf8")) as {
  errors: Array<{ code: string; httpStatus: number; retryable: boolean; defaultMessage: string }>;
};
const errors: Readonly<Record<string, ErrorDefinition>> = Object.fromEntries(
  catalog.errors.map((entry) => [entry.code, { httpStatus: entry.httpStatus, retryable: entry.retryable, message: entry.defaultMessage }]),
);

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    public readonly details: unknown[] = [],
  ) {
    super(errors[code]?.message ?? "服务内部错误");
  }

  get definition(): ErrorDefinition {
    const fallback = errors.INTERNAL_ERROR;
    if (!fallback) throw new Error("Frozen error catalog is missing INTERNAL_ERROR");
    return errors[this.code] ?? fallback;
  }
}

export function errorResponse(validator: ContractValidator, requestId: string, error: ApiError): {
  statusCode: number;
  body: unknown;
} {
  const body = {
    requestId,
    error: {
      code: error.code in errors ? error.code : "INTERNAL_ERROR",
      message: error.definition.message,
      retryable: error.definition.retryable,
      details: error.details,
    },
  };
  validator.assert("ErrorEnvelope", body);
  return { statusCode: error.definition.httpStatus, body };
}

export const contractHeaders = (requestId: string, version: "2.0.0" | "2.1.0" = CONTRACT_VERSION): Record<string, string> => ({
  "x-contract-version": version,
  "x-request-id": requestId,
});
