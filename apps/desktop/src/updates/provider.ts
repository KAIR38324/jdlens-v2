import { NsisUpdater, Provider, type AppUpdater, type UpdateCheckResult, type ResolvedUpdateFileInfo } from 'electron-updater';
import type { AppAdapter } from 'electron-updater/out/AppAdapter.js';
import type { ProviderRuntimeOptions } from 'electron-updater/out/providers/Provider.js';
import type { UpdateInfoAndProvider } from 'electron-updater/out/AppUpdater.js';
import { reject, type Candidate } from './manifest.js';

type Info = UpdateCheckResult['updateInfo'];
class SnapshotProvider extends Provider<Info> {
    private readonly info: Info;
    constructor(private readonly candidate: Candidate, runtime: ProviderRuntimeOptions) {
        super(runtime);
        const m = candidate.manifest;
        const files = [{ url: m.artifact.name, sha512: m.artifact.sha512, size: m.artifact.bytes, isAdminRightsRequired: false }];
        Object.freeze(files[0]); Object.freeze(files);
        this.info = Object.freeze({ version: m.version, releaseDate: m.publishedAt, files, path: m.artifact.name, sha512: m.artifact.sha512 });
    }
    async getLatestVersion(): Promise<Info> { return this.info; }
    resolveFiles(info: Info): ResolvedUpdateFileInfo[] {
        if (info !== this.info) reject('UPDATE_SNAPSHOT');
        return [{ url: new URL(this.candidate.url), info: this.info.files[0]! }];
    }
}
export class SnapshotUpdater extends NsisUpdater {
    private readonly snapshotProvider: SnapshotProvider;
    constructor(readonly candidate: Candidate, adapter?: AppAdapter) {
        let captured: SnapshotProvider | undefined;
        const capture = (provider: SnapshotProvider) => { captured = provider; };
        class BoundProvider extends SnapshotProvider {
            constructor(_options: unknown, _updater: AppUpdater, runtime: ProviderRuntimeOptions) { super(candidate, runtime); capture(this); }
        }
        super({ provider: 'custom', updateProvider: BoundProvider }, adapter);
        if (!captured) reject('UPDATE_SNAPSHOT');
        this.snapshotProvider = captured;
        this.autoDownload = false; this.autoInstallOnAppQuit = false; this.autoRunAppAfterInstall = false;
        this.channel = candidate.manifest.channel; this.allowDowngrade = false;
        this.disableWebInstaller = true; this.disableDifferentialDownload = true;
        this.logger = null;
    }
    protected override async getUpdateInfoAndProvider(): Promise<UpdateInfoAndProvider> {
        await this.app.whenReady();
        return { info: await this.snapshotProvider.getLatestVersion(), provider: this.snapshotProvider };
    }
}
