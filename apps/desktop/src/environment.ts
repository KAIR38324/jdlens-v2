/** Deliberately excludes PATH, NODE_*, proxies, credentials and test switches. */
export function serviceEnvironment(source: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
    const result: NodeJS.ProcessEnv = {};
    for (const name of ['SystemRoot', 'WINDIR', 'TEMP', 'TMP'])
        if (source[name])
            result[name] = source[name];
    result.NODE_ENV = 'production';
    return result;
}
