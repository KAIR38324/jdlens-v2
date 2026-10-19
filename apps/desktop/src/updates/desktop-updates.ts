import { app, dialog, Menu } from 'electron';
import { UpdateController, type UpdateUI } from './controller.js';
import { UpdateCache, defaultCacheRoot } from './cache.js';
import { parseConfig } from './manifest.js';
import { StartupUpdater } from './nsis-updater.js';
import { installDownloadGuard, type DownloadPermit } from './transport.js';
import { updateMenu } from './menu.js';
import { verifyLocalUpdateConfig } from './config.js';
declare const JDLENS_UPDATE_CONFIG: unknown;
export async function createDesktopUpdates(version: string): Promise<UpdateController> {
    const config = parseConfig(JDLENS_UPDATE_CONFIG);
    let cache: UpdateCache | undefined;
    if (config.enabled && process.platform === 'win32' && process.arch === 'x64') {
        try { cache = new UpdateCache(await defaultCacheRoot(app.getPath('home'), process.env.LOCALAPPDATA), config, version); } catch { /* Updates fail closed; the workbench remains usable. */ }
    }
    let controller: UpdateController;
    const render = () => Menu.setApplicationMenu(Menu.buildFromTemplate([
        { label: '文件', submenu: [{ role: 'quit', label: '退出' }] },
        { label: '编辑', submenu: [{ role: 'undo', label: '撤销' }, { role: 'redo', label: '重做' }, { type: 'separator' }, { role: 'cut', label: '剪切' }, { role: 'copy', label: '复制' }, { role: 'paste', label: '粘贴' }, { role: 'selectAll', label: '全选' }] },
        { label: '帮助', submenu: updateMenu(controller.view, { check: () => {
            if (!config.enabled) ui.notify('此版本未配置在线更新，请按发布说明手动更新。');
            else void controller.check(false);
        }, cancel: () => controller.cancel() }) },
    ]));
    const ui: UpdateUI = {
        changed: () => { if (app.isReady()) render(); },
        async askDownload(candidate) {
            const result = await dialog.showMessageBox({ type: 'question', title: 'JDLens 更新', message: `发现版本 ${candidate.manifest.version}，现在下载？`, detail: `安装包大小：${(candidate.manifest.artifact.bytes / 1048576).toFixed(1)} MiB。下载期间可以继续使用工作台；下载完成不会自动关闭应用。`, buttons: ['稍后', '下载更新'], defaultId: 0, cancelId: 0, noLink: true });
            return result.response === 1;
        },
        async askInstall(candidate) {
            const result = await dialog.showMessageBox({ type: 'question', title: '安装 JDLens 更新', message: `安装已下载的版本 ${candidate.manifest.version}？`, detail: '安装将在工作台打开前进行。安装完成后，请重新打开 JDLens。', buttons: ['稍后', '安装更新'], defaultId: 0, cancelId: 0, noLink: true });
            return result.response === 1;
        },
        notify(message) { void dialog.showMessageBox({ type: 'info', title: 'JDLens 更新', message }).catch(() => {}); },
    };
    controller = new UpdateController(config, version, cache, { ui, async create(candidate, offline) {
        if (!cache || !config.enabled) throw Error('UPDATE_DISABLED');
        await verifyLocalUpdateConfig(process.resourcesPath, config);
        const sdk = new StartupUpdater(candidate, cache, config);
        let permit: DownloadPermit | undefined = offline ? undefined : { url: candidate.url, bytes: candidate.manifest.artifact.bytes };
        installDownloadGuard(sdk.netSession, () => permit);
        return { sdk, networkOff() { permit = undefined; } };
    } });
    render(); return controller;
}
