import { timingSafeEqual } from 'node:crypto';
import { createServer, request, type IncomingMessage, type ServerResponse } from 'node:http';
export const SESSION_HEADER = 'x-jdlens-desktop-session';
type Options = {
    token: string;
    port: number;
    nextPort: number;
    api: (req: IncomingMessage, res: ServerResponse) => void;
    extension?: (req: IncomingMessage, res: ServerResponse, trusted: boolean) => void;
};
const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; frame-src 'self' blob:; base-uri 'none'; object-src 'none'; form-action 'self'; frame-ancestors 'none'";
function matches(value: unknown, token: string): boolean {
    if (typeof value !== 'string' || value.length !== token.length)
        return false;
    const a = Buffer.from(value), b = Buffer.from(token);
    return a.length === b.length && timingSafeEqual(a, b);
}
export function createGateway(options: Options) {
    const server = createServer((req, res) => {
        const port = options.port || req.socket.localPort;
        const host = `127.0.0.1:${port}`, origin = `http://${host}`;
        const hosts = req.rawHeaders.filter((_, i) => i % 2 === 0 && req.rawHeaders[i]?.toLowerCase() === 'host').length;
        const extensionPath = req.url?.startsWith('/desktop-extension/');
        const session = matches(req.headers[SESSION_HEADER], options.token);
        if (hosts !== 1 || req.headers.host !== host || (!extensionPath && req.headers.origin !== undefined && req.headers.origin !== origin) || (!extensionPath && !session) || !req.url?.startsWith('/') || req.url.startsWith('//')) {
            res.writeHead(403, { 'cache-control': 'no-store' }).end();
            return;
        }
        delete req.headers[SESSION_HEADER];
        res.setHeader('x-content-type-options', 'nosniff');
        res.setHeader('referrer-policy', 'no-referrer');
        if (extensionPath && options.extension) {
            if (session && req.headers.origin !== undefined && req.headers.origin !== origin) { res.writeHead(403).end(); return; }
            options.extension(req, res, session);
            return;
        }
        if (extensionPath) { res.writeHead(403).end(); return; }
        const pathname = req.url.split('?')[0]!;
        if (pathname.startsWith('/api/') || pathname.startsWith('/health/')) {
            options.api(req, res);
            return;
        }
        res.setHeader('content-security-policy', CSP);
        const headers = { ...req.headers, host: `127.0.0.1:${options.nextPort}` };
        delete headers.authorization;
        delete headers.cookie;
        const upstream = request({ host: '127.0.0.1', port: options.nextPort, path: req.url, method: req.method, headers }, response => {
            const responseHeaders = { ...response.headers };
            delete responseHeaders['set-cookie'];
            delete responseHeaders['content-security-policy'];
            res.writeHead(response.statusCode ?? 502, responseHeaders);
            response.pipe(res);
        });
        upstream.on('error', () => { if (!res.headersSent)
            res.writeHead(502, { 'cache-control': 'no-store' }); res.end('DESKTOP_WEB_UNAVAILABLE'); });
        req.on('aborted', () => upstream.destroy());
        res.on('close', () => upstream.destroy());
        req.pipe(upstream);
    });
    server.requestTimeout = 130000;
    server.headersTimeout = 15000;
    server.on('upgrade', (_req, socket) => socket.destroy());
    return server;
}
