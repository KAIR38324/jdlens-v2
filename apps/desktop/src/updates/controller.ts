import { authenticate, type Candidate, type UpdateConfig } from './manifest.js';
import { fetchEnvelope } from './transport.js';
import type { UpdateCache } from './cache.js';
import type { StartupUpdater } from './nsis-updater.js';

export type UpdateView = Readonly<{ status: 'disabled' | 'idle' | 'checking' | 'available' | 'downloading' | 'ready' | 'error'; message: string; percent: number }>;
export type UpdateUI = { changed(view: UpdateView): void; askDownload(candidate: Candidate): Promise<boolean>; askInstall(candidate: Candidate): Promise<boolean>; notify(message: string): void };
type SDK = Pick<StartupUpdater, 'checkForUpdates' | 'downloadUpdate' | 'apply'> & { on(event: 'download-progress', listener: (info: { transferred: number }) => void): unknown; off(event: 'download-progress', listener: (info: { transferred: number }) => void): unknown };
type Handle = { sdk: SDK; networkOff(): void };
type Dependencies = { ui: UpdateUI; create(candidate: Candidate, offline: boolean): Handle | Promise<Handle>; fetch?: typeof fetchEnvelope; now?: () => number };
export class UpdateController {
    view: UpdateView;
    private phase: 'boot' | 'waiting' | 'workbench' | 'installing' | 'closed' = 'boot';
    private startupStarted = false;
    private generation = 0;
    private operation: Promise<void> | undefined;
    private abort: AbortController | undefined;
    private token: NonNullable<Awaited<ReturnType<SDK['checkForUpdates']>>>['cancellationToken'];
    private available: Candidate | undefined;
    constructor(private readonly config: UpdateConfig, private readonly version: string, private readonly cache: UpdateCache | undefined, private readonly deps: Dependencies) {
        this.view = Object.freeze({ status: !config.enabled ? 'disabled' : cache ? 'idle' : 'error', message: !config.enabled ? '此版本未配置在线更新' : cache ? '检查更新' : '更新缓存不可用，请按更新帮助恢复', percent: 0 });
    }
    private set(status: UpdateView['status'], message: string, percent = 0): void {
        if (this.phase === 'closed') return;
        this.view = Object.freeze({ status, message, percent }); this.deps.ui.changed(this.view);
    }
    async startup(): Promise<'continue' | 'installing'> {
        if (this.phase === 'closed') return 'continue';
        if (this.startupStarted) return this.phase === 'installing' ? 'installing' : 'continue';
        this.startupStarted = true; let handle: Handle | undefined;
        const abort = new AbortController(); this.abort = abort;
        try {
            if (!this.config.enabled || !this.cache) return 'continue';
            await this.cache.initialize();
            // Capture exactly once, before any online activity or workbench can exist.
            const candidate = await this.cache.startup(); if (!candidate || abort.signal.aborted) return 'continue';
            handle = await this.deps.create(candidate, true);
            const result = await handle.sdk.checkForUpdates();
            if (abort.signal.aborted) return 'continue';
            if (!result?.isUpdateAvailable || result.updateInfo.version !== candidate.manifest.version) throw Error('UPDATE_SNAPSHOT');
            await handle.sdk.downloadUpdate(result.cancellationToken);
            await this.cache.verify(candidate);
            if (abort.signal.aborted) return 'continue';
            if (!(await this.deps.ui.askInstall(candidate)) || abort.signal.aborted) return 'continue';
            await this.cache.verify(candidate);
            if (abort.signal.aborted) return 'continue';
            if (await handle.sdk.apply(abort.signal)) { this.phase = 'installing'; return 'installing'; }
            this.set('error', '安装器未能启动，请稍后重试'); return 'continue';
        } catch { this.set('error', '更新缓存暂不可用，请按更新帮助恢复'); return 'continue'; }
        finally { handle?.networkOff(); this.abort = undefined; if (this.phase !== 'installing' && !abort.signal.aborted) this.phase = 'waiting'; }
    }
    async workbenchReady(): Promise<void> {
        if (this.phase !== 'waiting') return; this.phase = 'workbench';
        await this.check(true);
    }
    check(automatic = false): Promise<void> {
        if (this.phase !== 'workbench' || !this.config.enabled) return Promise.resolve();
        if (!this.cache) { if (!automatic) this.deps.ui.notify('更新缓存不可用，请按更新帮助恢复。资料仍保留在本机。'); return Promise.resolve(); }
        if (this.operation) return this.operation;
        const generation = ++this.generation;
        const active = () => generation === this.generation && this.phase === 'workbench';
        this.operation = this.performCheck(automatic, active).catch(error => {
            if (!active()) return;
            if (error instanceof Error && error.message === 'UPDATE_VERSION') {
                this.set('idle', '当前版本已是最新版本'); if (!automatic) this.deps.ui.notify('当前版本已是最新版本');
            } else { this.set('error', '更新暂不可用，请稍后重试'); if (!automatic) this.deps.ui.notify('更新失败，请稍后重试。资料仍保留在本机。'); }
        }).finally(() => { this.operation = undefined; this.abort = undefined; this.token = undefined; });
        return this.operation;
    }
    private async performCheck(automatic: boolean, active: () => boolean): Promise<void> {
        if (!this.config.enabled || !this.cache) return;
        if (automatic && !(await this.cache.reserveAutomaticCheck())) return;
        if (!active()) return;
        this.set('checking', '正在检查更新'); this.abort = new AbortController();
        const bytes = await (this.deps.fetch ?? fetchEnvelope)(`${this.config.httpsBase}channels/${this.config.channel}.json`, this.abort.signal);
        if (!active()) return;
        const candidate = authenticate(bytes, this.config, this.version, (this.deps.now ?? Date.now)(), await this.cache.state());
        await this.cache.accept(candidate); if (!active()) return;
        this.available = candidate; this.set('available', `发现版本 ${candidate.manifest.version}`);
        if (await this.deps.ui.askDownload(candidate) && active()) await this.download(candidate, active);
    }
    private async download(candidate: Candidate, active: () => boolean): Promise<void> {
        if (!this.cache) return;
        await this.cache.prepareDownload(candidate); if (!active()) return;
        const handle = await this.deps.create(candidate, false); let completed = false;
        let idle: ReturnType<typeof setTimeout> | undefined;
        const resetIdle = () => { clearTimeout(idle); idle = setTimeout(() => this.cancel(), 30000); };
        const deadline = setTimeout(() => this.cancel(), 30 * 60000);
        const progress = (info: { transferred: number }) => {
            if (!active()) return;
            if (!Number.isSafeInteger(info.transferred) || info.transferred > candidate.manifest.artifact.bytes || info.transferred < 0) { this.cancel(); return; }
            resetIdle(); this.set('downloading', '正在下载更新', Math.floor(100 * info.transferred / candidate.manifest.artifact.bytes));
        };
        handle.sdk.on('download-progress', progress);
        try {
            const result = await handle.sdk.checkForUpdates();
            if (!active()) return;
            if (!result?.isUpdateAvailable || result.updateInfo.version !== candidate.manifest.version || !result.cancellationToken) throw Error('UPDATE_SNAPSHOT');
            this.token = result.cancellationToken; resetIdle(); this.set('downloading', '正在下载更新');
            await handle.sdk.downloadUpdate(this.token); if (!active()) return;
            completed = true; await this.cache.complete(candidate);
            if (!active()) { await this.cache.discardCompletion(candidate); return; }
            this.set('ready', '更新已下载，下次启动可安装', 100);
            this.deps.ui.notify('更新已下载。资料保存后，请正常关闭应用，再重新打开以安装更新。');
        } finally {
            clearTimeout(idle); clearTimeout(deadline); handle.sdk.off('download-progress', progress); handle.networkOff();
            if (completed && !active()) await this.cache.discardCompletion(candidate);
        }
    }
    cancel(): void {
        if (this.phase !== 'workbench' || !this.operation) return;
        ++this.generation; this.abort?.abort(); this.token?.cancel(); this.set('idle', this.available ? '下载已取消，可重新检查更新' : '检查已取消');
    }
    close(): void { ++this.generation; this.abort?.abort(); this.token?.cancel(); this.phase = 'closed'; }
}
