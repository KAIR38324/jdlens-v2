import { buildSchemaBodies as legacyBodies, ref, SCHEMA_BASE } from './contract-source.mjs';

export const CONTRACT_VERSION = '2.1.0';
export { ref, SCHEMA_BASE };
export const LEGACY_VERSION = '2.0.0';
export const API13 = { id: 'API-13', path: '/ai/resumes:compose', request: 'ResumeComposeRequest', result: 'ResumeComposeResult', stream: false };
const text = (min = 0, max = 20000) => ({ type: 'string', minLength: min, maxLength: max });
const uuid = { type: 'string', format: 'uuid', pattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$' };
const datetime = { type: 'string', format: 'date-time' };
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const integer = { type: 'integer', minimum: 0 };
const arr = (items, minItems = 0, maxItems = 200) => ({ type: 'array', items, minItems, maxItems });
const obj = (properties, required = Object.keys(properties), extra = {}) => ({ type: 'object', additionalProperties: false, properties, required, ...extra });
const nullable = (value) => ({ anyOf: [value, { type: 'null' }] });
const r = (name) => ({ $ref: ref(name) });
const categories = ['work', 'projects', 'education', 'skills', 'certifications', 'awards', 'languages'];
const index = '(?:0|[1-9][0-9]*)';
const pathFor = (category, leaf = false) => ({ type: 'string', maxLength: 500, pattern: category === 'customSections'
  ? `^/customSections/${index}/items/${index}${leaf ? `/bullets/${index}` : ''}$`
  : `^/${category}/${index}${leaf ? `/bullets/${index}` : ''}$` });
const itemLocator = (category) => obj({ kind: { const: 'item' }, category: { const: category }, ...(category === 'customSections' ? { sectionId: uuid } : {}), itemId: uuid });
const summaryLocator = obj({ kind: { const: 'summary' } });
const itemBinding = (category) => obj({ locator: itemLocator(category), sourcePath: pathFor(category), snapshotPath: pathFor(category), targetPath: pathFor(category) });
const fieldMapping = (category) => obj({ locator: category === 'summary' ? summaryLocator : itemLocator(category), ...Object.fromEntries(['sourceFieldPath', 'snapshotFieldPath', 'targetFieldPath'].map((key) => [key, category === 'summary' ? { const: '/basics/summary' } : pathFor(category, true)])) });

export function buildSchemaBodies() {
  const schemas = structuredClone(legacyBodies());
  const add = (name, body) => { schemas[name] = body; };
  add('ResumeAssemblyDirection', obj({ functionCategory: text(1, 120), role: text(1, 120), industry: text(1, 120) }, ['functionCategory', 'role'], { description: 'User-supplied expression context, never evidence of a fact or a JD requirement.' }));
  add('ResumeAssemblySource', obj({ resumeId: uuid, sourceResumeVersion: integer, sourceSchemaVersion: { enum: [LEGACY_VERSION, CONTRACT_VERSION] } }, undefined, { description: 'Identity of the factual mother at capture. sourceResumeVersion is its integer CAS revision, not a contract version.' }));
  add('ResumeAssemblyItemLocator', { oneOf: [...categories, 'customSections'].map(itemLocator), description: 'Identity is scoped by category and custom sectionId plus itemId. Duplicate IDs in unrelated legacy scopes remain legal; ambiguous selected scopes fail domain validation.' });
  add('ResumeAssemblyLocator', { oneOf: [summaryLocator, ...categories.map(itemLocator), itemLocator('customSections')] });
  add('ResumeAssemblyItemBinding', { oneOf: [...categories, 'customSections'].map(itemBinding), description: 'RFC6901 paths relative to ResumeContent. sourcePath resolves in captured mother, snapshotPath in immutable selected original request snapshot, targetPath in the initial result content.' });
  add('ResumeAssemblySelection', obj({ includeSummary: { type: 'boolean' }, items: arr(r('ResumeAssemblyItemBinding'), 0, 630) }, undefined, { description: 'Drafts may clear selection. Generation and saved assets require at least one non-basics card. Preserve original order. Selection changes allocate a fresh snapshotId and increment inputRevision; mappings are fixed before dispatch.' }));
  const nonemptySelection = { allOf: [r('ResumeAssemblySelection'), { type: 'object', properties: { items: { type: 'array', minItems: 1 } } }] };
  add('ResumeAssemblyFieldMapping', { oneOf: ['summary', ...categories, 'customSections'].map(fieldMapping), description: 'Only summary and existing bullet string leaves may be rewritten. Names, roles/titles, institutions, dates, details, keywords and numeric relationships are protected facts, never targets.' });
  add('ResumeAssemblyAllowedTarget', obj({ targetId: uuid, mapping: r('ResumeAssemblyFieldMapping'), originalText: text(1, 6000) }, undefined, { description: 'Unique targetId binds exactly one allowed mapping and its immutable snapshot originalText. Unknown, duplicate, overlapping or unselected targets fail before provider invocation.' }));
  // Derived from the frozen EvidenceRef body; its API-01..12 interpretation is unchanged.
  add('ResumeAssemblyEvidenceRef', { ...structuredClone(schemas.EvidenceRef), description: 'API-13 only: entityId is the creation mother ID; fieldPath resolves against input.snapshot, never the live mother. itemId binds the containing scoped item; summary has null/no itemId. Quote/range must resolve and mapping traces to the captured mother.', properties: { ...structuredClone(schemas.EvidenceRef.properties), entityType: { const: 'resume' } } });
  add('ResumeAssemblyCreationMeta', { oneOf: [
    obj({ method: { const: 'facts' }, generatedAt: datetime, authorizedAt: datetime, snapshotHash: hash }),
    obj({ method: { const: 'direction-ai' }, generatedAt: datetime, authorizedAt: datetime, snapshotHash: hash, requestId: uuid, providerId: text(1, 80), model: text(1, 200), promptVersion: text(1, 80) }),
  ], description: 'Facts creation has no fabricated provider/model. snapshotHash is SHA-256 of canonical UTF-8 sourceContentSnapshot (sorted object keys, preserved arrays, no whitespace). User clicks authorize the exact selection/direction; only validated E1/E2 expression may auto-save. Key is never part of metadata.' });
  add('CustomResume', obj({
    meta: { allOf: [r('EntityMeta'), { type: 'object', properties: { schemaVersion: { const: CONTRACT_VERSION } } }] },
    name: { ...text(1, 200), pattern: '^\\S(?:[\\s\\S]*\\S)?$' }, language: structuredClone(schemas.Resume.properties.language),
    parentResumeId: uuid, sourceResumeVersion: integer, selection: nonemptySelection,
    sourceContentSnapshot: r('ResumeContent'), content: r('ResumeContent'), presentation: r('ResumePresentation'),
    direction: r('ResumeAssemblyDirection'), creationMeta: r('ResumeAssemblyCreationMeta'), assemblyTaskId: uuid, resultId: uuid,
    exportHistory: structuredClone(schemas.ResumeVariant.properties.exportHistory),
  }, ['meta', 'name', 'language', 'parentResumeId', 'sourceResumeVersion', 'selection', 'sourceContentSnapshot', 'content', 'presentation', 'creationMeta', 'assemblyTaskId', 'resultId', 'exportHistory'], {
    description: 'Independent full content/presentation asset. meta.id equals stable resultId; parentResumeId always resolves to Resume. sourceContentSnapshot contains selected original facts, including unchanged basics. Saved provenance is historical and never reapplied by array index after editing.',
    allOf: [{ if: { properties: { creationMeta: { type: 'object', properties: { method: { const: 'direction-ai' } }, required: ['method'] } }, required: ['creationMeta'] }, then: { properties: { direction: {} }, required: ['direction'] } }],
  }));
  const commonInput = { assemblyTaskId: uuid, resultId: uuid, inputRevision: integer, source: r('ResumeAssemblySource'), snapshotId: uuid, snapshot: r('ResumeContent'), direction: r('ResumeAssemblyDirection') };
  const aiRequest = (mode, input) => obj({ mode: { const: mode }, provider: r('ProviderInvocation'), outputLanguage: { enum: ['zh-CN', 'en-US'] }, promptVersion: text(1, 80), input }, ['mode', 'provider', 'outputLanguage', 'input']);
  add('ResumeComposeRequest', { oneOf: [
    aiRequest('selection-suggestions', obj({ ...commonInput, availableItems: arr(r('ResumeAssemblyItemBinding'), 1, 630) })),
    aiRequest('rewrite', obj({ ...commonInput, selection: nonemptySelection, allowedTargets: arr(r('ResumeAssemblyAllowedTarget'), 1, 1000) })),
  ], description: 'JSON-only API-13. Suggestions may send necessary mother facts. Rewrite sends only selected original content and necessary facts; no full business library, JD, credentials or unselected cards. requestId is the existing X-Request-Id header.' });
  add('ResumeAssemblySuggestion', obj({ suggestionId: uuid, locator: r('ResumeAssemblyItemLocator'), reason: text(1, 2000), evidenceRefs: arr(r('ResumeAssemblyEvidenceRef'), 1, 50) }, undefined, { description: 'Optional recommendation for an available scoped card, never an automatic checkbox mutation.' }));
  add('ResumeAssemblyProposal', obj({ proposalId: uuid, targetId: uuid, mapping: r('ResumeAssemblyFieldMapping'), originalText: text(1, 6000), suggestedText: text(1, 6000), reason: text(1, 2000), evidenceRefs: arr(r('ResumeAssemblyEvidenceRef'), 1, 50), evidenceLevel: { enum: ['E1', 'E2'] } }));
  add('ResumeAssemblyQuestion', obj({ questionId: uuid, evidenceLevel: { const: 'E3' }, question: text(1, 2000), locator: r('ResumeAssemblyLocator') }, ['questionId', 'evidenceLevel', 'question'], { description: 'Missing fact question only; never a text proposal or saved resume statement.' }));
  const resultIdentity = { assemblyTaskId: uuid, resultId: uuid, inputRevision: integer, snapshotId: uuid };
  add('ResumeComposeResult', { oneOf: [
    obj({ mode: { const: 'selection-suggestions' }, ...resultIdentity, suggestions: arr(r('ResumeAssemblySuggestion'), 0, 630), warnings: arr(r('Warning'), 0, 50) }),
    obj({ mode: { const: 'rewrite' }, ...resultIdentity, proposals: arr(r('ResumeAssemblyProposal'), 0, 1000), missingQuestions: arr(r('ResumeAssemblyQuestion'), 0, 100), rejectedE4Count: integer, warnings: arr(r('Warning'), 0, 50) }),
  ], description: 'Complete validated JSON only. No partial success. E3 stays in questions and E4 only in rejected count. Omitted optional rewrites retain original text with explicit warnings; an incomplete core result fails.' });
  add('API13SuccessResponse', obj({ requestId: uuid, data: r('ResumeComposeResult'), warnings: arr(r('Warning'), 0, 50), provider: text(1, 80), model: text(1, 200), promptVersion: text(1, 80), usage: r('Usage') }, ['requestId', 'data', 'warnings', 'provider', 'model', 'promptVersion']));
  add('ResumeAssemblyRequestIdentity', obj({ requestId: uuid, retryOfRequestId: nullable(uuid), inputRevision: integer, snapshotId: uuid, startedAt: datetime, status: { enum: ['active', 'completed', 'cancelled', 'invalidated'] }, requestSnapshot: { allOf: [r('ResumeComposeRequest'), { type: 'object', properties: { mode: { const: 'rewrite' } } }] } }));
  add('ResumeAssemblyCommit', obj({ commitId: uuid, resultId: uuid, inputRevision: integer, committedAt: datetime }));
  const activeTask = obj({
    taskId: uuid, resultId: uuid, stage: { enum: ['generating', 'validating', 'saving', 'completed'] },
    inputRevision: integer, source: r('ResumeAssemblySource'), sourceContentSnapshot: r('ResumeContent'), sourcePresentationSnapshot: r('ResumePresentation'),
    snapshotId: uuid, selectedContentSnapshot: r('ResumeContent'), selection: nonemptySelection,
    name: { ...text(1, 200), pattern: '^\\S(?:[\\s\\S]*\\S)?$' }, language: structuredClone(schemas.Resume.properties.language), presentation: r('ResumePresentation'),
    direction: r('ResumeAssemblyDirection'), method: { enum: ['facts', 'direction-ai'] }, sourceRevisionDecision: { enum: ['unchanged', 'use-captured', 'reload-required'] },
    request: r('ResumeAssemblyRequestIdentity'), validatedResult: r('CustomResume'), commit: r('ResumeAssemblyCommit'),
    error: r('ErrorObject'), cancelledAt: datetime, updatedAt: datetime, expiresAt: datetime,
  }, ['taskId', 'resultId', 'stage', 'inputRevision', 'source', 'sourceContentSnapshot', 'sourcePresentationSnapshot', 'snapshotId', 'selectedContentSnapshot', 'selection', 'name', 'language', 'presentation', 'method', 'sourceRevisionDecision', 'updatedAt', 'expiresAt'], {
    description: 'Generated payload of taskStates.kind=assemblyTask, not a new store or old AiTaskState capability. Allocate taskId/resultId once. Regeneration invalidates request and increments inputRevision; stable resultId survives retry. Completed retry returns same asset. Asset, index and commit/task transition share one CAS transaction that reads source existence/revision decision. Failed saving retains validatedResult. Tasks and raw AI responses are excluded from backup.',
    allOf: [
      { if: { properties: { stage: { enum: ['generating', 'validating'] }, method: { const: 'direction-ai' } }, required: ['stage', 'method'] }, then: { properties: { request: {} }, required: ['request'] } },
      { if: { properties: { stage: { enum: ['saving', 'completed'] } }, required: ['stage'] }, then: { properties: { validatedResult: {} }, required: ['validatedResult'] } },
      { if: { properties: { stage: { const: 'completed' } }, required: ['stage'] }, then: { properties: { commit: {} }, required: ['commit'] } },
      { if: { properties: { stage: { const: 'failed' } }, required: ['stage'] }, then: { properties: { error: {} }, required: ['error'] } },
      { if: { properties: { stage: { const: 'cancelled' } }, required: ['stage'] }, then: { properties: { cancelledAt: {} }, required: ['cancelledAt'] } },
      { if: { properties: { method: { const: 'direction-ai' } }, required: ['method'] }, then: { properties: { direction: {} }, required: ['direction'] } },
    ],
  });
  const partialTask = (stage, extraRequired = []) => obj({
    ...structuredClone(activeTask.properties), stage: { const: stage }, name: text(0, 200), selection: r('ResumeAssemblySelection'),
  }, ['taskId', 'resultId', 'stage', 'inputRevision', 'snapshotId', 'updatedAt', 'expiresAt', ...extraRequired]);
  add('ResumeAssemblyTask', { oneOf: [partialTask('draft'), activeTask, partialTask('failed', ['error']), partialTask('cancelled', ['cancelledAt'])], description: 'Generated taskStates.kind=assemblyTask payload. The first draft fixes taskId/resultId and can persist blank name, no mother and empty selection. Active stages require complete inputs. Failed/cancelled preserve even incomplete forms; no private draft DTO or second store. Commit is CAS atomic with entity/index and source check. Key/raw responses/tasks excluded from backup.' });
  // Preserve every legacy required field and enum. New live references are optional.
  schemas.Application.properties.customResumeId = nullable(uuid);
  schemas.Application.properties.customResumeSnapshot = obj({ assetId: uuid, deleted: { type: 'boolean' }, capturedAt: datetime, resume: r('CustomResume') }, undefined, { description: 'Separate complete historical custom asset snapshot. No expansion of linkedAssetSnapshots.assetType. After deleting a live asset, preserve this snapshot and null its live ID.' });
  schemas.Application.allOf = [ { not: { type: 'object', properties: { customResumeId: uuid, resumeVariantId: uuid }, required: ['customResumeId', 'resumeVariantId'] } } ];
  schemas.BackupPackage.properties.entities.properties.customResumes = arr(r('CustomResume'), 0, 10000);
  return schemas;
}

export const makeSchemaDocument = (name, body, sourceHashes) => ({ $schema: 'https://json-schema.org/draft/2020-12/schema', $id: ref(name), title: name, ...body, 'x-jdlens-contract-version': CONTRACT_VERSION, 'x-jdlens-source-hashes': sourceHashes });
