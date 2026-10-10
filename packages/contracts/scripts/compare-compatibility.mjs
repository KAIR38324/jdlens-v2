// Deliberately exhaustive structural comparison, including legacy checker blind spots.
export function structuralDiff(oldValue, nextValue, path = '') {
  if (JSON.stringify(oldValue) === JSON.stringify(nextValue)) return [];
  if (!oldValue || !nextValue || typeof oldValue !== 'object' || typeof nextValue !== 'object' || Array.isArray(oldValue) || Array.isArray(nextValue)) return [{ path, before: oldValue, after: nextValue }];
  const diffs = [];
  for (const key of new Set([...Object.keys(oldValue), ...Object.keys(nextValue)])) {
    if (key === 'x-jdlens-contract-version' || key === 'x-jdlens-source-hashes') continue;
    const escaped = key.replaceAll('~', '~0').replaceAll('/', '~1');
    diffs.push(...structuralDiff(oldValue[key], nextValue[key], `${path}/${escaped}`));
  }
  return diffs;
}
export const isApprovedIncrement = (schema, diff) =>
  schema === 'Application.schema.json' && ['/properties/customResumeId', '/properties/customResumeSnapshot', '/allOf'].includes(diff.path) && diff.before === undefined
  || schema === 'BackupPackage.schema.json' && diff.path === '/properties/entities/properties/customResumes' && diff.before === undefined;
