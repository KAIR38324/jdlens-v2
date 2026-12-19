import { app, BrowserWindow, dialog, ipcMain, safeStorage, session, shell, utilityProcess, type UtilityProcess } from 'electron';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { serviceEnvironment } from './environment.js';
import { ORIGIN, PARTITION, PRODUCT_NAME, profileDirectory, APP_ID } from './paths.js';
import { stopChildren, waitForReady } from './lifecycle.js';
import { desktopPage, startupBackground } from './startup-page.js';
import { SESSION_HEADER } from './gateway.js';
import { secretOperation } from './secret-ipc.js';
import { externalLinkRequest } from './external-link.js';
import { verifyRuntime } from './resources.js';
import { createDesktopUpdates } from './updates/desktop-updates.js';
import type { UpdateController } from './updates/controller.js';
type Options = {
    runtimeRoot: string;
    appData: string;
    codeRoot: string;
    version: string;
};
function ownedOrigin(url: string): boolean { try {
    const value = new URL(url);
    return value.protocol === 'http:' && value.origin === ORIGIN;
}
catch {
    return false;
} }

export async function runDesktop(options: Options): Promise<void> {
    app.setName(PRODUCT_NAME);
    app.setAppUserModelId(APP_ID);
    const profile = profileDirectory(options.appData);
    app.setPath('userData', profile);
    app.setPath('sessionData', profile);
    if (!app.requestSingleInstanceLock()) {
        app.quit();
        return;
    }
    let window: BrowserWindow | null = null, quitting = false, stopping: Promise<void> | undefined;
    const children: UtilityProcess[] = [];
    const updateState: { controller?: UpdateController } = {};
    const stop = () => stopping ??= (async () => { await stopChildren(children); })();
    app.on('second-instance', () => { if (window && !window.isDestroyed()) {
        if (window.isMinimized())
            window.restore();
        window.show();
        window.focus();
    } });
    app.on('before-quit', event => { if (quitting)
        return; event.preventDefault(); quitting = true; updateState.controller?.close(); void stop().finally(() => app.quit()); });
    app.on('window-all-closed', () => app.quit());
    await app.whenReady();
    const updates = await createDesktopUpdates(options.version);
    updateState.controller = updates;
    if (quitting) { updates.close(); return; }
    if (await updates.startup() === 'installing' || quitting) return;
    const ses = session.fromPartition(PARTITION, { cache: true });
    ses.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
    ses.setPermissionCheckHandler(() => false);
    const token = randomBytes(32).toString('hex');
    ses.webRequest.onBeforeRequest((details, callback) => {
        const scheme = details.url.split(':')[0];
        callback({ cancel: scheme === 'http' || scheme === 'https' ? !ownedOrigin(details.url) : !['data', 'blob', 'devtools'].includes(scheme ?? '') });
    });
    ses.webRequest.onBeforeSendHeaders((details, callback) => {
        const headers = { ...details.requestHeaders };
        for (const key of Object.keys(headers))
            if (key.toLowerCase() === SESSION_HEADER)
                delete headers[key];
        if (ownedOrigin(details.url))
            headers[SESSION_HEADER] = token;
        callback({ requestHeaders: headers });
    });
    window = new BrowserWindow({ width: 1440, height: 960, minWidth: 800, minHeight: 600, title: `JDLens ${options.version}`, show: false, backgroundColor: startupBackground, webPreferences: { session: ses, preload: join(options.codeRoot, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true, webviewTag: false, devTools: !app.isPackaged, spellcheck: false } });
    const owner = window.webContents;
    owner.on('page-title-updated', (event, title) => { event.preventDefault(); window?.setTitle(`${title.slice(0, 120)} · ${options.version}`); });
    owner.on('will-attach-webview', event => event.preventDefault());
    owner.on('will-frame-navigate', (event) => { if (!ownedOrigin(event.url))
        event.preventDefault(); });
    const requestExternal = externalLinkRequest(async (url) => {
        const choice = await dialog.showMessageBox(window!, { type: 'question', title: '打开外部链接', message: '在系统浏览器中打开此链接？', detail: url, buttons: ['取消', '打开链接'], defaultId: 0, cancelId: 0, noLink: true });
        return choice.response === 1;
    }, url => shell.openExternal(url));
    owner.setWindowOpenHandler(({ url }) => { void requestExternal(url); return { action: 'deny' }; });
    owner.on('render-process-gone', () => { void stop(); });
    owner.on('destroyed', () => { void stop(); });
    for (const operation of ['protect', 'unprotect'] as const) {
        const channel = `jdlens:secret:${operation}`;
        ipcMain.handle(channel, (event, value: unknown) => {
            let origin = '';
            try {
                origin = new URL(event.senderFrame?.url ?? '').origin;
            }
            catch { /* invalid sender */ }
            return secretOperation(operation, value, { senderId: event.sender.id, ownerId: owner.id, mainFrame: event.senderFrame === owner.mainFrame, origin }, safeStorage);
        });
        owner.once('destroyed', () => ipcMain.removeHandler(channel));
    }
    let failureShown = false;
    let preloadFailed = false, enteringWorkbench = false;
    const fail = async (code: string) => { if (failureShown || quitting)
        return; failureShown = true; await stop(); if (window && !window.isDestroyed())
        { await window.loadURL(desktopPage(code, options.version)); window.show(); } };
    owner.on('preload-error', () => {
        preloadFailed = true;
        if (enteringWorkbench) { owner.stop(); void fail('DESKTOP_PRELOAD_FAILED'); }
    });
    const fork = (name: string) => {
        const child = utilityProcess.fork(join(options.codeRoot, `${name}-service.mjs`), [], { env: serviceEnvironment(process.env), cwd: options.runtimeRoot, stdio: 'pipe', serviceName: `JDLens ${name}` });
        children.push(child);
        child.stdout?.on('data', () => { });
        child.stderr?.on('data', () => { });
        child.on('exit', () => { if (!stopping && !quitting)
            void fail('DESKTOP_SERVICE_EXITED'); });
        return child;
    };
    try {
        if (!existsSync(join(options.codeRoot, 'preload.cjs')))
            throw Error('DESKTOP_PRELOAD_FAILED');
        await window.loadURL(desktopPage('STARTING', options.version));
        window.show();
        const bridgeReady = await owner.executeJavaScript(`(() => { const b = globalThis.jdlensDesktop; return !!b && typeof b === 'object' && Object.keys(b).sort().join(',') === 'protect,unprotect,version' && b.version === 1 && typeof b.protect === 'function' && typeof b.unprotect === 'function'; })()`);
        if (preloadFailed || bridgeReady !== true)
            throw Error('DESKTOP_PRELOAD_FAILED');
        await verifyRuntime(options.runtimeRoot, options.version);
        for (const file of ['web/apps/web/server.js', 'api/apps/api/dist/app.js', 'web/apps/web/public/fonts/pdf/metrics.json'])
            if (!existsSync(join(options.runtimeRoot, file)))
                throw Error('DESKTOP_RESOURCES_MISSING');
        const web = fork('web'), webReady = waitForReady(web);
        web.postMessage({ type: 'start', root: options.runtimeRoot, parentPid: process.pid });
        const webInfo = await webReady;
        const gateway = fork('gateway'), gatewayReady = waitForReady(gateway);
        gateway.postMessage({ type: 'start', root: options.runtimeRoot, parentPid: process.pid, token, nextPort: webInfo.port, extensionConfig: join(profile, 'extension-pairing.json') });
        await gatewayReady;
        const startupUrl = `${ORIGIN}/`;
        const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 30000);
        try {
            const response = await fetch(startupUrl, { headers: { [SESSION_HEADER]: token }, signal: controller.signal });
            if (!response.ok)
                throw Error('DESKTOP_WEB_FAILED');
            await response.arrayBuffer();
        }
        finally {
            clearTimeout(timeout);
        }
        if (stopping)
            throw Error('DESKTOP_SERVICE_EXITED');
        enteringWorkbench = true;
        await window.loadURL(startupUrl);
        if (preloadFailed)
            throw Error('DESKTOP_PRELOAD_FAILED');
        void updates.workbenchReady();
    }
    catch (error) {
        const allowed = ['DESKTOP_PORT_IN_USE', 'DESKTOP_RESOURCES_MISSING', 'DESKTOP_START_TIMEOUT', 'DESKTOP_SERVICE_EXITED', 'DESKTOP_PRELOAD_FAILED'];
        const code = error instanceof Error && allowed.includes(error.message) ? error.message : 'DESKTOP_START_FAILED';
        await fail(code);
    }
}
