import { createHash } from 'node:crypto';

// Canonical protocol JSON sorts object keys recursively and preserves arrays.
const canonical = (value) => value === null || typeof value !== 'object' ? JSON.stringify(value) : Array.isArray(value) ? `[${value.map(canonical).join(',')}]` : `{${Object.keys(value).filter((key) => value[key] !== undefined).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
const digest = (value) => createHash('sha256').update(canonical(value)).digest('hex');

// All data are synthetic. Original fixtures are inputs, never rewritten.
export function buildAssemblyFixtures(legacyResume, legacyApplication) {
  const uid = (n) => `13000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const now = '2026-10-10T08:00:00Z';
  const clone = (value) => structuredClone(value);
  const mother = clone(legacyResume.content);
  const bullet = '将批处理耗时从 30 分钟降至 12 分钟。';
  const selected = { itemId: uid(3), title: '合成科技', subtitle: '软件工程师', bullets: [bullet] };
  mother.work = [0, 1, 2].map((n) => ({ itemId: uid(40 + n), title: `合成机构 ${n}`, bullets: ['维护内部系统。'] })).concat(selected);
  mother.projects = []; mother.education = []; mother.skills = [];
  for (const category of ['certifications', 'awards', 'languages', 'customSections']) mother[category] = [];
  mother.basics.summary = '负责软件系统维护。';
  const snapshot = clone(mother); snapshot.work = [clone(selected)];
  const source = { resumeId: legacyResume.meta.id, sourceResumeVersion: 17, sourceSchemaVersion: '2.0.0' };
  const direction = { functionCategory: '技术', role: '软件工程师', industry: '互联网' };
  const locator = { kind: 'item', category: 'work', itemId: selected.itemId };
  const binding = { locator, sourcePath: '/work/3', snapshotPath: '/work/0', targetPath: '/work/0' };
  const selection = { includeSummary: true, items: [binding] };
  const mapping = { locator, sourceFieldPath: '/work/3/bullets/0', snapshotFieldPath: '/work/0/bullets/0', targetFieldPath: '/work/0/bullets/0' };
  const identities = { assemblyTaskId: uid(1), resultId: uid(2), inputRevision: 0, snapshotId: uid(4) };
  const provider = { providerId: 'kimi', model: 'synthetic-model' };
  const rewrite = { mode: 'rewrite', provider, outputLanguage: 'zh-CN', promptVersion: 'resume-compose/1.0.0', input: { ...identities, source, snapshot, direction, selection, allowedTargets: [{ targetId: uid(5), mapping, originalText: bullet }] } };
  const suggestions = { mode: 'selection-suggestions', provider, outputLanguage: 'zh-CN', input: { ...identities, source, snapshot, direction, availableItems: [binding] } };
  const evidence = { entityType: 'resume', entityId: source.resumeId, itemId: selected.itemId, fieldPath: '/work/0/bullets/0', quote: bullet };
  const data = { mode: 'rewrite', ...identities, proposals: [{ proposalId: uid(6), targetId: uid(5), mapping, originalText: bullet, suggestedText: '优化批处理，将耗时从 30 分钟降至 12 分钟。', reason: '按技术方向调整语序，保持事实。', evidenceRefs: [evidence], evidenceLevel: 'E2' }], missingQuestions: [{ questionId: uid(7), evidenceLevel: 'E3', question: '是否还有可提供的直接事实证据？', locator }], rejectedE4Count: 1, warnings: [] };
  const envelope = (data) => ({ requestId: uid(8), data, warnings: [], provider: provider.providerId, model: provider.model, promptVersion: 'resume-compose/1.0.0' });
  const facts = {
    meta: { id: uid(2), schemaVersion: '2.1.0', revision: 0, createdAt: now, updatedAt: now, archivedAt: null },
    resultId: uid(2), assemblyTaskId: uid(1), name: '技术方向事实版本', language: 'zh-CN', parentResumeId: source.resumeId, sourceResumeVersion: 17,
    selection, sourceContentSnapshot: snapshot, content: clone(snapshot), presentation: clone(legacyResume.presentation),
    creationMeta: { method: 'facts', generatedAt: now, authorizedAt: now, snapshotHash: digest(snapshot) }, exportHistory: [],
  };
  const ai = clone(facts); ai.direction = direction; ai.creationMeta = { ...facts.creationMeta, method: 'direction-ai', requestId: uid(8), providerId: provider.providerId, model: provider.model, promptVersion: 'resume-compose/1.0.0' }; ai.content.work[0].bullets[0] = data.proposals[0].suggestedText;
  const task = { taskId: uid(1), resultId: uid(2), stage: 'draft', inputRevision: 0, source, sourceContentSnapshot: mother, sourcePresentationSnapshot: clone(legacyResume.presentation), snapshotId: uid(4), selectedContentSnapshot: snapshot, selection, name: facts.name, language: facts.language, presentation: clone(legacyResume.presentation), method: 'facts', sourceRevisionDecision: 'unchanged', updatedAt: now, expiresAt: '2026-10-17T08:00:00Z' };
  const requestIdentity = { requestId: uid(8), retryOfRequestId: null, inputRevision: 0, snapshotId: uid(4), startedAt: now, status: 'active', requestSnapshot: rewrite };
  const app = { ...clone(legacyApplication), customResumeId: uid(2), customResumeSnapshot: { assetId: uid(2), deleted: false, capturedAt: now, resume: clone(facts) } };
  app.resumeVariantId = null; app.meta.schemaVersion = '2.1.0'; app.jdId = null;
  const backupMother = clone(legacyResume); backupMother.content = clone(mother); backupMother.meta.revision = 17;
  const entities = { resumes: [backupMother], resumeVariants: [], jds: [], applications: [app], applicationEvents: [], questions: [], selfIntroDrafts: [], mockInterviewSessions: [], activities: [], viewConfigs: [], customResumes: [facts] };
  const makeBackup = (entities, version) => {
    const counts = Object.fromEntries(Object.entries(entities).flatMap(([key, list]) => [[key, list.length], [`fileSha256.${key}`, digest(list)]]));
    const base = { schemaVersion: version, appVersion: version, exportedAt: now, source: 'synthetic-contract-fixture', entities, counts, dependencyCheck: { valid: true, issues: [] }, exclusions: ['apiKeys', 'originalFiles', 'caches', 'temporaryAiResponses', 'runtimeLogs'] };
    return { ...base, checksum: digest(base) };
  };
  const backup = makeBackup(entities, '2.1.0');
  const oldEntities = clone(entities); delete oldEntities.customResumes; oldEntities.applications = [clone(legacyApplication)];
  const oldBackup = makeBackup(oldEntities, '2.0.0');
  const entries = {
    'rewrite.request': ['ResumeComposeRequest', rewrite], 'rewrite.response': ['API13SuccessResponse', envelope(data)],
    'suggestions.request': ['ResumeComposeRequest', suggestions], 'suggestions.response': ['API13SuccessResponse', envelope({ mode: 'selection-suggestions', ...identities, suggestions: [{ suggestionId: uid(9), locator, reason: '直接证据适合该方向。', evidenceRefs: [evidence] }], warnings: [] })],
    'custom-facts': ['CustomResume', facts], 'custom-direction-ai': ['CustomResume', ai],
    'assembly-task': ['ResumeAssemblyTask', task], 'application-custom': ['Application', app], 'backup-mixed': ['BackupPackage', backup], 'backup-original-2.0': ['BackupPackage', oldBackup],
    'compose-validation-error': ['ErrorEnvelope', { requestId: uid(8), error: { code: 'VALIDATION_SCHEMA', message: '合成字段校验错误', retryable: false, details: [{ path: '/input/allowedTargets', reason: 'unknown-target' }] } }],
    'compose-provider-error': ['ErrorEnvelope', { requestId: uid(8), error: { code: 'PROVIDER_RESPONSE_INVALID', message: '合成完整响应校验失败', retryable: true, details: [{ reason: 'schema' }] } }],
  };
  for (const stage of ['draft', 'generating', 'validating', 'saving', 'completed', 'failed', 'cancelled']) {
    const stageTask = { ...clone(task), stage };
    if (['generating', 'validating'].includes(stage)) Object.assign(stageTask, { method: 'direction-ai', direction, request: clone(requestIdentity) });
    if (['saving', 'completed'].includes(stage)) stageTask.validatedResult = clone(facts);
    if (stage === 'completed') stageTask.commit = { commitId: uid(10), resultId: uid(2), inputRevision: 0, committedAt: now };
    if (stage === 'failed') { stageTask.error = { code: 'INTERNAL_ERROR', message: '合成保存失败', retryable: true, details: [] }; stageTask.validatedResult = clone(facts); }
    if (stage === 'cancelled') stageTask.cancelledAt = now;
    entries[`task-${stage}`] = ['ResumeAssemblyTask', stageTask];
  }
  return entries;
}
