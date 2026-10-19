/** Keep immutable Next build seeds readable without writing into the install. */
export function configureDesktopNextRuntime(source) {
  const match = source.match(/^const nextConfig = ([^\r\n]+)\r?$/mu);
  if (!match) throw Error('DESKTOP_STANDALONE_CONFIG_UNSUPPORTED');
  const configuration = JSON.parse(match[1]);
  if (!configuration.experimental || typeof configuration.experimental !== 'object' || Array.isArray(configuration.experimental)) {
    throw Error('DESKTOP_STANDALONE_CONFIG_UNSUPPORTED');
  }
  configuration.experimental.isrFlushToDisk = false;
  configuration.cacheMaxMemorySize = 50 * 1024 * 1024;
  return source.replace(match[0], `const nextConfig = ${JSON.stringify(configuration)}`);
}
