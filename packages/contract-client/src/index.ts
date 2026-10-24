/**
 * Public entry point of @jdlens/contract-client.
 *
 * Everything exported here is either generated from the frozen
 * `packages/contracts` 2.0.0 / 2.1.0 artifacts (types, runtime schema bundle) or a
 * thin transport/validation layer over them. No business DTOs are
 * handwritten in this package.
 */
export { CONTRACT_VERSION, createContractClient } from "./client.js";
export type {
  AnalyzeJdRequest,
  AssistResumeFieldsRequest,
  ContractClient,
  ContractClientOptions,
  ComposeResumeOptions,
  ComposeResumeRequest,
  ComposeResumeResponse,
  FetchJdRequest,
  FetchJdResponse,
  FetchLike,
  GenerateInterviewReportRequest,
  GenerateQuestionsRequest,
  GenerateSelfIntroRequest,
  HealthLiveResponse,
  HealthReadyResponse,
  NextInterviewTurnRequest,
  ParseResumeFileInput,
  ParseResumeFileResponse,
  ReportMatchRequest,
  RequestOptions,
  RewriteResumeRequest,
  StreamRequestOptions,
  StructureResumeRequest,
  TestConnectionRequest,
  TestConnectionResponse,
} from "./client.js";
export { ContractError, ContractValidationError } from "./errors.js";
export type { SchemaValidationIssue } from "./errors.js";
export { SseParser, consumeEventStream } from "./sse.js";
export type { ConsumeEventStreamOptions, StreamCallbacks, StreamEventWire } from "./sse.js";
export { SCHEMA_TITLES, assertValid, getFrozenSchema, getValidator, validateSchema, validateRelaxedWizardDraft, validateRelaxedImportTask } from "./validator.js";
export type { SchemaValidationResult } from "./validator.js";
export { CURRENT_CONTRACT_VERSION, CURRENT_SCHEMA_TITLES, assertCurrentValid, getCurrentFrozenSchema, getCurrentValidator, validateCurrentSchema, validateVersionedSchema } from "./validator.js";
export { validateLocalImportTask, validateMarkdownParseResult } from './markdown.js';
export type { MarkdownParseResult, ResumeImportTask, ImportSourceResult } from './markdown.js';
