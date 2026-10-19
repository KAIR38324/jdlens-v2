import { spawn, execFile } from 'node:child_process';
import { join, resolve } from 'node:path';
import type { AppAdapter } from 'electron-updater/out/AppAdapter.js';
import type { InstallOptions } from 'electron-updater/out/BaseUpdater.js';
import { SnapshotUpdater } from './provider.js';
import { authenticate, reject, type Candidate, type EnabledConfig } from './manifest.js';
import type { UpdateCache } from './cache.js';

type OwnedChild = { pid?: number | undefined; on(event: 'error', callback: (error: Error) => void): unknown; unref(): void };
type InstallSpawn = (file: string, args: string[], env: NodeJS.ProcessEnv) => OwnedChild;
function installEnvironment(): NodeJS.ProcessEnv {
    const result: NodeJS.ProcessEnv = {};
    for (const key of ['SystemRoot', 'WINDIR', 'TEMP', 'TMP', 'USERPROFILE', 'LOCALAPPDATA', 'APPDATA']) if (process.env[key]) result[key] = process.env[key];
    return result;
}
async function strictWindowsSignature(file: string): Promise<void> {
    if (process.platform !== 'win32' || !process.env.SystemRoot) reject('UPDATE_AUTHENTICODE');
    const encodedPath = Buffer.from(file).toString('base64');
    const script = `$ProgressPreference='SilentlyContinue';$ErrorActionPreference='Stop';$s=Get-AuthenticodeSignature -LiteralPath ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${encodedPath}')));@{status=$s.Status.ToString();path=$s.Path;subject=$s.SignerCertificate.Subject}|ConvertTo-Json -Compress`;
    const executable = join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const output = await new Promise<string>((yes, no) => execFile(executable, ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { windowsHide: true, timeout: 20000, maxBuffer: 65536, env: installEnvironment() }, (error, stdout, stderr) => error || stderr ? no(Error('UPDATE_AUTHENTICODE')) : yes(stdout)));
    try { const result = JSON.parse(output) as Record<string, unknown>; if (result.status !== 'Valid' || typeof result.path !== 'string' || resolve(result.path).toLowerCase() !== resolve(file).toLowerCase() || typeof result.subject !== 'string' || !result.subject) reject('UPDATE_AUTHENTICODE'); } catch { reject('UPDATE_AUTHENTICODE'); }
}
export class StartupUpdater extends SnapshotUpdater {
    private approvedPath: string | undefined;
    private attempted = false;
    private handedOff = false;
    constructor(candidate: Candidate, private readonly cache: UpdateCache, private readonly config: EnabledConfig, adapter?: AppAdapter,
        private readonly spawnInstaller: InstallSpawn = (file, args, env) => spawn(file, args, { detached: true, stdio: 'ignore', windowsHide: true, shell: false, env }), private readonly now: () => number = Date.now) { super(candidate, adapter); }
    async apply(signal?: AbortSignal): Promise<boolean> {
        if (this.attempted || signal?.aborted) return false; this.attempted = true;
        const state = await this.cache.state(); if (!state) reject('UPDATE_INSTALL');
        const fresh = authenticate(Buffer.from(this.candidate.envelope), this.config, this.cache.currentVersion, this.now(), state);
        if (fresh.digest !== this.candidate.digest) reject('UPDATE_INSTALL');
        const file = await this.cache.verify(fresh);
        if (this.config.publisherNames.length) {
            await strictWindowsSignature(file);
            if (await this.verifyUpdateCodeSignature([...this.config.publisherNames], file) !== null) reject('UPDATE_AUTHENTICODE');
        }
        if (signal?.aborted) return false;
        this.approvedPath = file;
        this.quitAndInstall(true, false);
        return this.handedOff;
    }
    protected override doInstall(options: InstallOptions): boolean {
        if (!this.approvedPath || !options.isSilent || options.isForceRunAfter || options.isAdminRightsRequired || this.installerPath !== this.approvedPath || this.handedOff) return false;
        try {
            const child = this.spawnInstaller(this.approvedPath, ['--updated', '/S'], installEnvironment());
            child.on('error', () => this.dispatchError(Error('UPDATE_INSTALL_CREATE')));
            if (child.pid === undefined) return false;
            child.unref(); this.handedOff = true; return true;
        } catch { this.dispatchError(Error('UPDATE_INSTALL_CREATE')); return false; }
    }
}
