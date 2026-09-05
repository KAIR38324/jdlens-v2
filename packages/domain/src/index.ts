/**
 * Public entry point of @jdlens/domain: pure, IO-free business rules.
 * No React, HTTP, or IndexedDB imports are allowed in this package.
 */
export {
  BACKUP_EXCLUSIONS,
  buildBackupPackage,
  canonicalStringify,
  verifyBackupPackage,
} from "./backup.js";
export type {
  BackupDependencyCheck,
  BackupPackage,
  BuildBackupPackageInput,
  HashFn,
  SchemaValidator,
  VerifyBackupOptions,
  VerifyBackupResult,
} from "./backup.js";
export {
  RELATIONS,
  buildDependencyGraph,
  findDanglingReferences,
  planDeletion,
} from "./dependencies.js";
export type {
  DeletionOption,
  DeletionPlan,
  DependencyEdge,
  DependencyGraph,
  DependentImpact,
  RelationSpec,
} from "./dependencies.js";
export {
  COLLECTION_SCHEMA_TITLES,
  ENTITY_COLLECTION_KEYS,
  emptyEntityCollection,
} from "./types.js";
export type {
  Activity,
  Application,
  ApplicationEvent,
  BaseEntity,
  EntityCollection,
  EntityCollectionKey,
  EntityMeta,
  JD,
  LinkedAssetSnapshot,
  MockInterviewSession,
  Question,
  Resume,
  ResumeVariant,
  SelfIntroDraft,
  ViewConfig,
} from "./types.js";
export {
  SEARCH_INDEX_VERSION,
  buildSearchTokens,
  documentMatches,
  extractSearchTexts,
  queryTokens,
  tokenize,
} from "./search.js";
export {
  WIZARD_STEPS,
  WIZARD_STEP_COUNT,
  blockingWizardIssues,
  computeCompleteness,
  createWizardDraft,
  defaultSectionOrder,
  emptyResumeContent,
  isCampusFirstStructure,
  validateWizardContent,
  wizardDraftToResume,
} from "./wizard.js";
export type {
  CreateWizardDraftOptions,
  WizardCompletionInput,
  WizardIssue,
  WizardIssueCode,
  WizardStepId,
} from "./wizard.js";
export {
  CommandStack,
  createFieldUpdateCommand,
  createPaperCommand,
  createReorderCommand,
  createSetHiddenCommand,
  createTemplateCommand,
} from "./commands.js";
export type { EditorCommand } from "./commands.js";
export {
  analyzeLayout,
  buildLayoutFlow,
  contrastRatio,
  estimateLines,
  textUnits,
} from "./layout.js";
export type { LayoutOptions } from "./layout.js";
export {
  IllegalTaskTransitionError,
  canTransitionTask,
  createAiTaskState,
  isTerminalTaskStatus,
  transitionAiTask,
} from "./task-state.js";
export type {
  AiTaskStatus,
  CreateAiTaskStateInput,
  TransitionPatch,
} from "./task-state.js";
export {
  JD_ANALYSIS_FIELDS,
  JD_TEXT_SIMILARITY_THRESHOLD,
  analysisToFieldEvidence,
  applyJdAnalysis,
  buildConfirmedFields,
  buildExperienceYearsRange,
  buildJdFromFetch,
  buildJdFromManual,
  buildJdFromPaste,
  diffJdAnalysis,
  fieldSource,
  flattenAnalysisFields,
  hashJdUrl,
  isFetchableUrl,
  isUserEditedField,
  jdSourceUrlHash,
  jdTextSimilarity,
  normalizeJdUrl,
  replaceFieldEvidence,
  userEditedEvidence,
  userEvidence,
} from "./jd.js";
export type {
  BuildJdFromFetchInput,
  BuildJdFromManualInput,
  BuildJdFromPasteInput,
  JdAnalysisField,
  JdBuilderMeta,
  JdFieldDiff,
} from "./jd.js";
export {
  applyFragmentDecision,
  buildReviewModel,
  canTransitionImportStage,
  createImportTask,
  decisionForFragment,
  finalizeImportReview,
  FRAGMENT_TARGET_FIELDS,
  IMPORT_ACCEPTED_FILE_EXTENSIONS,
  IMPORT_ACCEPTED_MIME_TYPES,
  IMPORT_EXTRA_SECTION_TITLE,
  IMPORT_FILE_MAX_BYTES,
  IMPORT_PIPELINE_STAGES,
  IllegalImportStageTransitionError,
  importReviewToResume,
  isFragmentTargetField,
  preflightImportFileMeta,
  recordFragmentDecision,
  resolveImportEvidence,
  transitionImportTask,
  validateImportCommit,
} from "./import-review.js";
export type {
  CreateImportTaskOptions,
  FinalizedImportReview,
  FragmentDecision,
  FragmentTargetField,
  ImportEvidenceResolution,
  ImportPreflightErrorCode,
  ImportPreflightInput,
  ImportPreflightResult,
  ImportResumeInput,
  ImportStage,
  ImportTransitionPatch,
  ReviewFragment,
} from "./import-review.js";
export { summarizeLayoutIssues } from "./layout.js";
export type { LayoutIssueSummary } from "./layout.js";
export {
  IllegalMatchTaskTransitionError,
  buildResumeVariant,
  buildVariantContent,
  canApplyProposal,
  canTransitionMatchTask,
  createMatchTask,
  decisionFor,
  diffResumeContents,
  evidenceRefResolvesInResume,
  extractNumberTokens,
  immutableFieldPathsForContent,
  listAddressableTexts,
  numbersPreserved,
  promotePartialProposals,
  proposalAdoptability,
  recordMatchDecision,
  transitionMatchTask,
} from "./match.js";
export type {
  BuildResumeVariantInput,
  ContentDiff,
  CreateMatchTaskInput,
  MatchDecisionValue,
  MatchTaskStage,
  ProposalAdoptability,
  VariantContentResult,
} from "./match.js";
