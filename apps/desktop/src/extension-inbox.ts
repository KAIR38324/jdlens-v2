import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { validateSchema } from '@jdlens/contract-client/validation';
import type { CapturePayload } from '@jdlens/contract-client/generated';

const TTL = 600_000, PAIR_TTL = 300_000, LIMIT = 1_300_000;
const EXT_ORIGIN = /^chrome-extension:\/\/[a-p]{32}$/u;
const HEX = /^[a-f0-9]{64}$/u, ID = /^[a-f0-9-]{36}$/u;
const hash = (v: string) => createHash('sha256').update(v).digest('hex');
const equal = (a: string, b: string) => { const aa = Buffer.from(a), bb = Buffer.from(b); return aa.length === bb.length && timingSafeEqual(aa, bb); };
type Binding = { origin: string; hash: string };
type Entry = { handoffId: string; nonce: string; expiresAt: string; payload: CapturePayload; digest: string; source: string; owner?: string };
type Tombstone = { nonce: string; owner: string; outcome: string; at: number; source: string; captureId: string; digest: string };
type Json = Record<string, unknown>;

function object(value: unknown): value is Json { return !!value && typeof value === 'object' && !Array.isArray(value); }
function keys(value: Json, allowed: string[]) { return Object.keys(value).length === allowed.length && allowed.every(k => Object.hasOwn(value, k)); }
function fail(code: string): never { throw Error(code); }

/** A write-only extension capability. No desktop session token or business storage enters this class. */
export class ExtensionInbox {
    private bindings: Binding[] = [];
    private pairing: { hash: string; until: number } | undefined;
    private entries = new Map<string, Entry>();
    private tombstones = new Map<string, Tombstone>();
    private hits: number[] = [];
    private queue: Promise<void> = Promise.resolve();
    private configIssue = false;
    constructor(private readonly configFile: string, private readonly now = () => Date.now()) {}

    async load() {
        try {
            const raw = await readFile(this.configFile, 'utf8');
            if (Buffer.byteLength(raw) > 16_384) fail('EXTENSION_CONFIG');
            const config: unknown = JSON.parse(raw);
            if (!object(config) || !keys(config, ['version', 'bindings']) || config.version !== 1 || !Array.isArray(config.bindings) || config.bindings.length > 8) fail('EXTENSION_CONFIG');
            const bindings: Binding[] = [];
            for (const item of config.bindings) {
                if (!object(item) || !keys(item, ['origin', 'hash']) || typeof item.origin !== 'string' || !EXT_ORIGIN.test(item.origin) || typeof item.hash !== 'string' || !HEX.test(item.hash)) fail('EXTENSION_CONFIG');
                bindings.push({ origin: item.origin, hash: item.hash });
            }
            this.bindings = bindings;
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'ENOENT') { this.bindings = []; this.configIssue = true; }
        }
    }
    private async persist(bindings: Binding[]) {
        await mkdir(dirname(this.configFile), { recursive: true });
        const temporary = `${this.configFile}.${randomUUID()}.tmp`;
        await writeFile(temporary, JSON.stringify({ version: 1, bindings }), { mode: 0o600, flag: 'wx' });
        await rename(temporary, this.configFile);
        this.bindings = bindings;
        this.configIssue = false;
    }
    private sweep() {
        for (const [id, item] of this.entries) if (Date.parse(item.expiresAt) <= this.now()) {
            this.tombstones.set(id, { nonce: item.nonce, owner: item.owner ?? '', outcome: 'expired', at: this.now(), source: item.source, captureId: item.payload.captureId, digest: item.digest });
            this.entries.delete(id);
        }
        for (const [id, item] of this.tombstones) if (item.at + 3_600_000 <= this.now()) this.tombstones.delete(id);
        if (this.pairing && this.pairing.until <= this.now()) this.pairing = undefined;
    }
    private async operation(path: string, input: Json, origin: string, credential: string, trusted: boolean): Promise<unknown> {
        this.sweep();
        if (trusted) {
            if (path === 'manage') {
                if (!keys(input, ['action'])) fail('invalid');
                if (input.action === 'pair') {
                    if (this.configIssue) fail('unavailable');
                    const code = randomBytes(16).toString('hex');
                    this.pairing = { hash: hash(code), until: this.now() + PAIR_TTL };
                    return { code, expiresAt: new Date(this.pairing.until).toISOString(), paired: this.bindings.length };
                }
                if (input.action === 'revoke') { await this.persist([]); this.pairing = undefined; this.entries.clear(); this.tombstones.clear(); }
                else if (input.action !== 'status') fail('invalid');
                return { paired: this.bindings.length, pairingActive: !!this.pairing, needsReset: this.configIssue };
            }
            if (path === 'pending' && keys(input, [])) return { items: [...this.entries.values()].map(e => ({ handoffId: e.handoffId, title: e.payload.title, company: e.payload.company, expiresAt: e.expiresAt })) };
            if (path === 'resolve') {
                if (!keys(input, ['handoffId', 'owner']) || typeof input.handoffId !== 'string' || !ID.test(input.handoffId) || typeof input.owner !== 'string' || !ID.test(input.owner)) fail('invalid');
                const item = this.entries.get(input.handoffId);
                if (!item) fail(this.tombstones.get(input.handoffId)?.outcome ?? 'not-found');
                if (item.owner && item.owner !== input.owner) fail('reserved');
                item.owner = input.owner;
                return { handoffId: item.handoffId, nonce: item.nonce, expiresAt: item.expiresAt, payload: item.payload };
            }
            if (path === 'finalize') {
                if (!keys(input, ['handoffId', 'owner', 'nonce', 'outcome']) || typeof input.handoffId !== 'string' || typeof input.owner !== 'string' || typeof input.nonce !== 'string' || !['accept', 'cancel'].includes(String(input.outcome))) fail('invalid');
                const outcome = input.outcome === 'accept' ? 'consumed' : 'cancelled';
                const item = this.entries.get(input.handoffId), dead = this.tombstones.get(input.handoffId);
                if (!item) {
                    if (dead && dead.owner === input.owner && equal(dead.nonce, input.nonce) && dead.outcome === outcome) return { ok: true };
                    fail(dead?.outcome ?? 'not-found');
                }
                if (item.owner !== input.owner || !equal(item.nonce, input.nonce)) fail('nonce-mismatch');
                this.entries.delete(item.handoffId);
                this.tombstones.set(item.handoffId, { nonce: item.nonce, owner: input.owner, outcome, at: this.now(), source: item.source, captureId: item.payload.captureId, digest: item.digest });
                return { ok: true };
            }
            fail('invalid');
        }
        if (!EXT_ORIGIN.test(origin)) fail('forbidden');
        if (this.configIssue) fail('forbidden');
        this.hits = this.hits.filter(at => at + 60_000 > this.now());
        if (this.hits.length >= 60) fail('busy');
        this.hits.push(this.now());
        if (path === 'pair') {
            if (!keys(input, ['code', 'key']) || typeof input.code !== 'string' || !/^[a-f0-9]{32}$/u.test(input.code) || typeof input.key !== 'string' || !HEX.test(input.key)) fail('invalid');
            if (!this.pairing || !equal(hash(input.code), this.pairing.hash)) fail('pairing-expired');
            const binding = { origin, hash: hash(input.key) };
            const bindings = this.bindings.filter(b => b.origin !== origin);
            if (bindings.length >= 8) fail('busy');
            await this.persist([...bindings, binding]);
            this.pairing = undefined;
            return { ok: true };
        }
        if (!['capture', 'cancel'].includes(path) || !HEX.test(credential) || !this.bindings.some(b => b.origin === origin && equal(b.hash, hash(credential)))) fail('forbidden');
        const source = `${origin}:${hash(credential)}`;
        if (path === 'cancel') {
            if (!keys(input, ['captureId']) || typeof input.captureId !== 'string' || !ID.test(input.captureId)) fail('invalid');
            for (const item of this.tombstones.values()) if (item.source === source && item.captureId === input.captureId) return { ok: true };
            for (const item of this.entries.values()) if (item.source === source && item.payload.captureId === input.captureId) {
                this.entries.delete(item.handoffId);
                this.tombstones.set(item.handoffId, { nonce: item.nonce, owner: item.owner ?? '', outcome: 'cancelled', at: this.now(), source, captureId: input.captureId, digest: item.digest });
                return { ok: true };
            }
            if (this.tombstones.size + this.entries.size >= 128) fail('busy');
            // A cancel arriving before a slow/retried capture prevents later resurrection.
            this.tombstones.set(randomUUID(), { nonce: '', owner: '', outcome: 'cancelled', at: this.now(), source, captureId: input.captureId, digest: '' });
            return { ok: true };
        }
        if (!keys(input, ['payload']) || !validateSchema('CapturePayload', input.payload).valid) fail('invalid');
        const payload = input.payload as CapturePayload;
        if (!payload.userConfirmed) fail('invalid');
        // JSON property order can change after chrome.storage serialization.
        // CapturePayload is flat; identity follows values, not transport key order.
        const ordered = Object.fromEntries(Object.entries(payload).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
        const digest = hash(JSON.stringify(ordered));
        for (const item of this.entries.values()) if (item.source === source && item.payload.captureId === payload.captureId) {
            if (item.digest !== digest) fail('capture-mismatch');
            return { ok: true, handoffId: item.handoffId };
        }
        for (const [id, item] of this.tombstones) if (item.source === source && item.captureId === payload.captureId) {
            if (item.digest && item.digest !== digest) fail('capture-mismatch');
            return { ok: true, handoffId: id, terminal: true };
        }
        // Bounded memory, including tombstones; never evict an unexpired replay guard.
        if (this.entries.size >= 10 || this.tombstones.size + this.entries.size >= 128) fail('busy');
        const entry: Entry = { handoffId: randomUUID(), nonce: randomBytes(16).toString('hex'), expiresAt: new Date(this.now() + TTL).toISOString(), payload, digest, source };
        this.entries.set(entry.handoffId, entry);
        return { ok: true, handoffId: entry.handoffId };
    }
    /** Called only after gateway validates Host. Trusted means its existing session gate passed. */
    async handle(req: IncomingMessage, res: ServerResponse, trusted: boolean) {
        res.setHeader('cache-control', 'no-store');
        const path = req.url?.slice('/desktop-extension/'.length);
        const external = path === 'pair' || path === 'capture' || path === 'cancel';
        const origin = req.headers['x-jdlens-extension-origin'];
        if (!trusted) {
            if (!external || typeof origin !== 'string' || !EXT_ORIGIN.test(origin) || (req.headers.origin !== undefined && req.headers.origin !== origin)) { res.writeHead(403).end(); return; }
            // Privileged extension fetch may omit Origin; ordinary web preflights are rejected.
            res.setHeader('access-control-allow-origin', origin);
            res.setHeader('vary', 'Origin');
        } else if (external) { res.writeHead(403).end(); return; }
        if (req.method !== 'POST' && !(trusted && path === 'pending' && req.method === 'GET')) { res.writeHead(405).end(); return; }
        const finish = async () => {
            try {
                let input: Json = {};
                if (req.method === 'POST') {
                    if (req.headers['content-type'] !== 'application/json') fail('invalid');
                    let length = 0; const chunks: Buffer[] = [];
                    for await (const raw of req) { const chunk = Buffer.from(raw); length += chunk.length; if (length > LIMIT) fail('too-large'); chunks.push(chunk); }
                    const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
                    if (!object(parsed)) fail('invalid'); input = parsed;
                }
                const run = this.queue.then(() => this.operation(path ?? '', input, typeof origin === 'string' ? origin : '', typeof req.headers['x-jdlens-extension-key'] === 'string' ? req.headers['x-jdlens-extension-key'] : '', trusted));
                this.queue = run.then(() => {}, () => {});
                const result = await run;
                res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(result));
            } catch (error) {
                const code = error instanceof Error && ['invalid', 'forbidden', 'busy', 'pairing-expired', 'not-found', 'reserved', 'expired', 'consumed', 'cancelled', 'nonce-mismatch', 'capture-mismatch', 'too-large'].includes(error.message) ? error.message : 'unavailable';
                res.writeHead(code === 'forbidden' ? 403 : code === 'busy' ? 429 : 400, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: false, error: code }));
            }
        };
        await finish();
    }
    /** Physical TTL cleanup even when the user is idle. */
    tick() { this.sweep(); }
}
