import { lstat, readFile, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

const unsupported = () => Error('DESKTOP_NEXT_APP_ROUTE_UNSUPPORTED');
/** A compiled App route may legitimately be named docs; source docs stay pruned. */
export async function copyCompiledNextAppRoutes(sourceServer, targetServer, copyRuntimeTree) {
  const manifest = JSON.parse(await readFile(join(sourceServer, 'app-paths-manifest.json'), 'utf8'));
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) throw unsupported();
  const entries = Object.values(manifest);
  if (!entries.length || entries.some(entry => typeof entry !== 'string' || !/^app\/(?:[^/]+\/)*(?:page|route)\.js$/u.test(entry) || entry.includes('\\') || /[\u0000-\u001f:]/u.test(entry) || entry.split('/').some(part => part === '.' || part === '..'))) throw unsupported();
  const sourceApp = resolve(sourceServer, 'app');
  const canonicalApp = await realpath(sourceApp);
  const directories = new Map();
  for (const entry of entries) {
    const from = resolve(sourceServer, entry), to = resolve(targetServer, entry);
    const scoped = relative(canonicalApp, await realpath(from));
    if (isAbsolute(scoped) || scoped === '..' || scoped.startsWith('..' + sep)) throw unsupported();
    const parts = entry.split('/');
    let current = resolve(sourceServer);
    for (let index = 0; index < parts.length; index++) {
      current = join(current, parts[index]);
      const info = await lstat(current);
      if (info.isSymbolicLink() || (index === parts.length - 1 ? !info.isFile() : !info.isDirectory())) throw unsupported();
    }
    directories.set(dirname(from), dirname(to));
  }
  // Validate the entire manifest before writing any supplemental directory.
  for (const [from, to] of directories) await copyRuntimeTree(from, to);
  for (const entry of entries) {
    const info = await lstat(resolve(targetServer, entry));
    if (!info.isFile() || info.isSymbolicLink()) throw unsupported();
  }
}
