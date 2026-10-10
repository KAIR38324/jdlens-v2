// Executable contract invariants for fixtures. Schema validates structure first.
// This is not the production natural-language fact-safety engine.
export const atPointer = (value, path) => {
  if (typeof path !== 'string' || !/^(?:\/(?:[^~/]|~0|~1)*)*$/u.test(path)) return undefined;
  const parts = path === '' ? [] : path.slice(1).split('/').map((part) => part.replaceAll('~1', '/').replaceAll('~0', '~'));
  let cursor = value;
  for (const part of parts) {
    if (!cursor || typeof cursor !== 'object' || !Object.hasOwn(cursor, part)) return undefined;
    cursor = cursor[part];
  }
  return cursor;
};
const key = (locator) => locator.kind === 'summary' ? 'summary' : `${locator.category}/${locator.sectionId ?? ''}/${locator.itemId}`;
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const itemMatches = (snapshot, locator) => locator.category === 'customSections'
  ? (snapshot.customSections ?? []).filter((section) => section.sectionId === locator.sectionId).flatMap((section) => section.items.filter((item) => item.itemId === locator.itemId))
  : (snapshot[locator.category] ?? []).filter((item) => item.itemId === locator.itemId);
const pathLocator = (snapshot, path) => {
  if (path === '/basics/summary') return { kind: 'summary' };
  const parts = path.split('/').slice(1);
  const custom = parts[0] === 'customSections';
  const item = atPointer(snapshot, '/' + parts.slice(0, custom ? 4 : 2).join('/'));
  return item?.itemId ? { kind: 'item', category: parts[0], ...(custom ? { sectionId: snapshot.customSections[Number(parts[1])]?.sectionId } : {}), itemId: item.itemId } : null;
};
const snapshotCards = (snapshot) => [
  ...['work', 'projects', 'education', 'skills', 'certifications', 'awards', 'languages'].flatMap((category) => (snapshot[category] ?? []).map((item) => ({ kind: 'item', category, itemId: item.itemId }))),
  ...(snapshot.customSections ?? []).flatMap((section) => section.items.map((item) => ({ kind: 'item', category: 'customSections', sectionId: section.sectionId, itemId: item.itemId }))),
];

export function validateComposeInput(request) {
  const input = request.input, errors = [], rewrite = request.mode === 'rewrite';
  const bindings = rewrite ? input.selection.items : input.availableItems;
  const seen = new Set(), paths = new Set();
  if (rewrite && bindings.length === 0) errors.push('select at least one non-basics item');
  for (const binding of bindings) {
    const identity = key(binding.locator);
    if (seen.has(identity)) errors.push('ambiguous scoped selected identity');
    seen.add(identity);
    if (paths.has(binding.snapshotPath) || paths.has(binding.targetPath)) errors.push('ambiguous item paths');
    paths.add(binding.snapshotPath); paths.add(binding.targetPath);
    if (itemMatches(input.snapshot, binding.locator).length !== 1 || !equal(pathLocator(input.snapshot, binding.snapshotPath + '/bullets/0'), binding.locator)) errors.push('snapshot binding does not resolve to one scoped item');
    if (!equal(atPointer(input.snapshot, binding.snapshotPath), atPointer(input.snapshot, binding.targetPath))) errors.push('initial result target does not match snapshot');
  }
  if (rewrite) {
    if (snapshotCards(input.snapshot).some((locator) => !seen.has(key(locator)))) errors.push('rewrite snapshot contains unselected cards');
    if (!input.selection.includeSummary && input.snapshot.basics.summary !== '') errors.push('unselected summary sent to rewrite');
    const targetIds = new Set(), targetPaths = new Set();
    for (const target of input.allowedTargets) {
      const mapping = target.mapping, identity = key(mapping.locator);
      if (targetIds.has(target.targetId) || targetPaths.has(mapping.targetFieldPath)) errors.push('duplicate allowed target');
      targetIds.add(target.targetId); targetPaths.add(mapping.targetFieldPath);
      if (mapping.locator.kind === 'summary') {
        if (!input.selection.includeSummary) errors.push('summary target is unselected');
      } else {
        const matches = bindings.filter((binding) => key(binding.locator) === identity);
        if (matches.length !== 1) errors.push('unknown or ambiguous target locator');
        else for (const [field, root] of [['sourceFieldPath', 'sourcePath'], ['snapshotFieldPath', 'snapshotPath'], ['targetFieldPath', 'targetPath']]) {
          if (!mapping[field].startsWith(matches[0][root] + '/bullets/')) errors.push('target mapping escapes selected binding');
          const suffixes = ['sourceFieldPath', 'snapshotFieldPath', 'targetFieldPath'].map((fieldName) => mapping[fieldName].split('/bullets/')[1]);
          if (new Set(suffixes).size !== 1) errors.push('target leaf indices changed');
        }
      }
      if (!equal(pathLocator(input.snapshot, mapping.snapshotFieldPath), mapping.locator)) errors.push('target locator mismatch');
      if (atPointer(input.snapshot, mapping.snapshotFieldPath) !== target.originalText) errors.push('target originalText mismatch');
    }
  }
  return errors;
}

const evidenceErrors = (ref, input, expectedLocator) => {
  const errors = [], value = atPointer(input.snapshot, ref.fieldPath), locator = pathLocator(input.snapshot, ref.fieldPath);
  if (ref.entityType !== 'resume' || ref.entityId !== input.source.resumeId || typeof value !== 'string' || !locator) return ['evidence source/path mismatch'];
  if (locator.kind === 'summary' ? ref.itemId != null : ref.itemId !== locator.itemId) errors.push('evidence itemId mismatch');
  if (expectedLocator && !equal(locator, expectedLocator)) errors.push('evidence points to another selected scope');
  if (ref.quote == null && ref.range == null) errors.push('no quoted/ranged evidence');
  if (ref.quote != null && (ref.quote.length === 0 || !value.includes(ref.quote))) errors.push('evidence quote mismatch');
  if (ref.range != null) {
    const points = Array.from(value), { start, end } = ref.range;
    if (end <= start || end > points.length || (ref.quote != null && ref.quote !== points.slice(start, end).join(''))) errors.push('evidence range mismatch');
  }
  return errors;
};
export function validateComposeExchange(request, result) {
  const errors = validateComposeInput(request), input = request.input;
  for (const field of ['assemblyTaskId', 'resultId', 'inputRevision', 'snapshotId']) if (result[field] !== input[field]) errors.push(`stale result ${field}`);
  if (result.mode !== request.mode) return [...errors, 'result mode mismatch'];
  const ids = new Set();
  if (result.mode === 'selection-suggestions') {
    const available = input.availableItems.map((binding) => key(binding.locator));
    for (const suggestion of result.suggestions) {
      if (ids.has(key(suggestion.locator)) || !available.includes(key(suggestion.locator))) errors.push('duplicate/unknown suggestion');
      ids.add(key(suggestion.locator));
      for (const ref of suggestion.evidenceRefs) errors.push(...evidenceErrors(ref, input, suggestion.locator));
    }
  } else {
    const proposalIds = new Set();
    for (const proposal of result.proposals) {
      if (proposalIds.has(proposal.proposalId)) errors.push('duplicate proposalId');
      proposalIds.add(proposal.proposalId);
      const target = input.allowedTargets.find((entry) => entry.targetId === proposal.targetId);
      if (ids.has(proposal.targetId)) errors.push('duplicate proposed target');
      ids.add(proposal.targetId);
      if (!target || !equal(target.mapping, proposal.mapping) || proposal.originalText !== target.originalText) { errors.push('unknown/mismatched proposal target'); continue; }
      for (const ref of proposal.evidenceRefs) errors.push(...evidenceErrors(ref, input));
      const numbers = (value) => value.match(/\d+(?:\.\d+)?/gu) ?? [];
      if (!equal(numbers(proposal.originalText), numbers(proposal.suggestedText))) errors.push('numeric facts changed');
    }
    for (const question of result.missingQuestions) if (question.locator && question.locator.kind !== 'summary' && !input.selection.items.some((binding) => equal(binding.locator, question.locator))) errors.push('question uses unknown locator');
  }
  return errors;
}

export function validateAssemblyTask(task) {
  const errors = [];
  if (task.validatedResult && (task.validatedResult.meta.id !== task.resultId || task.validatedResult.resultId !== task.resultId || task.validatedResult.assemblyTaskId !== task.taskId || task.validatedResult.parentResumeId !== task.source?.resumeId || task.validatedResult.sourceResumeVersion !== task.source?.sourceResumeVersion)) errors.push('validated asset identity mismatch');
  if (task.commit && (task.commit.resultId !== task.resultId || task.commit.inputRevision !== task.inputRevision)) errors.push('commit identity mismatch');
  if (task.request && (task.request.inputRevision !== task.inputRevision || task.request.snapshotId !== task.snapshotId)) errors.push('request identity mismatch');
  if (task.request) {
    const input = task.request.requestSnapshot.input;
    if (input.assemblyTaskId !== task.taskId || input.resultId !== task.resultId || input.inputRevision !== task.inputRevision || input.snapshotId !== task.snapshotId || !equal(input.source, task.source) || !equal(input.snapshot, task.selectedContentSnapshot)) errors.push('embedded request identity mismatch');
    errors.push(...validateComposeInput(task.request.requestSnapshot));
  }
  for (const binding of task.selection?.items ?? []) {
    const original = atPointer(task.sourceContentSnapshot, binding.sourcePath), selected = atPointer(task.selectedContentSnapshot, binding.snapshotPath);
    if (!original || !selected || !equal(original, selected) || !equal(pathLocator(task.sourceContentSnapshot, binding.sourcePath + '/bullets/0'), binding.locator)) errors.push('captured mother selection mismatch');
  }
  return errors;
}
