import { request as httpsRequest } from 'node:https';
import type { ClientRequest, IncomingMessage } from 'node:http';
import type { Session } from 'electron';
import { reject } from './manifest.js';

type MetadataRequest = (url: URL, callback: (response: IncomingMessage) => void) => ClientRequest;
export async function fetchEnvelope(url: string, signal: AbortSignal, request: MetadataRequest = (target, callback) => httpsRequest(target, { method: 'GET', headers: { accept: 'application/json' } }, callback)): Promise<Buffer> {
    const target = new URL(url);
    if (target.protocol !== 'https:' || target.username || target.password || target.hash || target.search || target.href !== url || signal.aborted) reject('UPDATE_NETWORK');
    return new Promise<Buffer>((resolve, fail) => {
        let req: ClientRequest | undefined, settled = false;
        const timer = setTimeout(() => finish(), 30000);
        const abort = () => finish();
        function finish(bytes?: Buffer) {
            if (settled) return; settled = true; clearTimeout(timer); signal.removeEventListener('abort', abort);
            if (bytes) resolve(bytes); else { req?.destroy(); fail(Error('UPDATE_NETWORK')); }
        }
        signal.addEventListener('abort', abort, { once: true });
        try {
            req = request(target, response => {
                const length = response.headers['content-length'];
                if (response.statusCode !== 200 || response.headers.location || response.headers['content-encoding'] || (length !== undefined && (!/^\d+$/u.test(length) || Number(length) > 32768))) { response.destroy(); finish(); return; }
                const chunks: Buffer[] = []; let total = 0;
                response.on('data', (chunk: Buffer) => { total += chunk.length; if (total > 32768) { response.destroy(); finish(); } else chunks.push(chunk); });
                response.on('error', () => finish()); response.on('aborted', () => finish());
                response.on('end', () => finish(Buffer.concat(chunks)));
            });
            req.on('error', () => finish()); req.setTimeout(15000, () => finish()); req.end();
        } catch { finish(); }
    });
}
export type DownloadPermit = Readonly<{ url: string; bytes: number }>;
export function downloadAllowed(url: string, permit: DownloadPermit | undefined): boolean {
    if (!permit || url !== permit.url) return false;
    try { const u = new URL(url); return u.protocol === 'https:' && !u.username && !u.password && !u.search && !u.hash && u.href === url; } catch { return false; }
}
export function responseAllowed(status: number, headers: Record<string, string[]>, permit: DownloadPermit | undefined): boolean {
    if (!permit || status !== 200) return false;
    const normalized = Object.fromEntries(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]));
    return normalized['content-length']?.length === 1 && normalized['content-length'][0] === String(permit.bytes) && !normalized.location && !normalized['content-encoding'] && !normalized['transfer-encoding'];
}
export function installDownloadGuard(ses: Session, permit: () => DownloadPermit | undefined): void {
    ses.webRequest.onBeforeRequest((details, callback) => callback({ cancel: !downloadAllowed(details.url, permit()) }));
    ses.webRequest.onBeforeSendHeaders((details, callback) => callback({ cancel: !downloadAllowed(details.url, permit()), requestHeaders: { Accept: 'application/octet-stream' } }));
    ses.webRequest.onHeadersReceived((details, callback) => callback({ cancel: !downloadAllowed(details.url, permit()) || !responseAllowed(details.statusCode, details.responseHeaders ?? {}, permit()) }));
}
