import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createGateway } from './gateway.js';
import { ORIGIN, PORT } from './paths.js';
import { watchParent } from './service-parent.js';
import { ExtensionInbox } from './extension-inbox.js';
type Api = {
    ready(): Promise<void>;
    routing(req: IncomingMessage, res: ServerResponse): void;
    beginShutdown(): void;
    abortInFlight(): void;
    close(): Promise<void>;
};
let api: Api | undefined, server: ReturnType<typeof createGateway> | undefined, stopping = false;
async function stop() {
    if (stopping)
        return;
    stopping = true;
    api?.beginShutdown();
    const forced = setTimeout(() => { api?.abortInFlight(); server?.closeAllConnections(); process.exit(0); }, 2000);
    server?.close();
    api?.abortInFlight();
    await api?.close();
    clearTimeout(forced);
    process.exit(0);
}
process.parentPort.on('message', event => {
    const m = event.data as {
        type?: string;
        root?: string;
        token?: string;
        nextPort?: number;
        parentPid?: number;
        extensionConfig?: string;
    };
    if (m.type === 'stop') {
        void stop();
        return;
    }
    if (m.type !== 'start' || typeof m.root !== 'string' || typeof m.token !== 'string' || !/^[a-f0-9]{64}$/u.test(m.token) || !Number.isInteger(m.nextPort) || !Number.isInteger(m.parentPid))
        return;
    watchParent(m.parentPid!, () => void stop());
    void (async () => {
        const module = await import(pathToFileURL(join(m.root!, 'api/apps/api/dist/app.js')).href) as {
            buildApp: (options: object) => Api;
        };
        api = module.buildApp({ runtime: { host: '127.0.0.1', port: PORT, corsOrigins: [ORIGIN], trustProxy: false, rateLimitWindowMs: 60000, rateLimitMax: 60, aiConcurrency: 4, aiTimeoutMs: 120000, nonAiTimeoutMs: 30000, shutdownGraceMs: 2000 } });
        await api.ready();
        if (typeof m.extensionConfig !== 'string') throw Error('DESKTOP_EXTENSION_CONFIG');
        const inbox = new ExtensionInbox(m.extensionConfig);
        await inbox.load();
        setInterval(() => inbox.tick(), 10_000).unref();
        server = createGateway({ token: m.token!, port: PORT, nextPort: m.nextPort!, api: (req, res) => api!.routing(req, res), extension: (req, res, trusted) => { void inbox.handle(req, res, trusted); } });
        server.once('error', (error: NodeJS.ErrnoException) => { process.parentPort.postMessage({ type: 'failed', code: error.code === 'EADDRINUSE' ? 'DESKTOP_PORT_IN_USE' : 'DESKTOP_GATEWAY_FAILED' }); void stop(); });
        server.listen(PORT, '127.0.0.1', () => process.parentPort.postMessage({ type: 'ready', port: PORT, pid: process.pid }));
    })().catch(() => { process.parentPort.postMessage({ type: 'failed', code: 'DESKTOP_API_FAILED' }); void stop(); });
});
