import { app } from 'electron';
import { join } from 'node:path';
import { runDesktop } from './desktop.js';
declare const JDLENS_VERSION: string;
if (app.isPackaged) {
    app.commandLine.removeSwitch('remote-debugging-port');
    app.commandLine.removeSwitch('remote-debugging-pipe');
}
// Production paths and identity are never controlled by inherited env/CLI.
void runDesktop({ runtimeRoot: join(process.resourcesPath, 'runtime'), appData: app.getPath('appData'), codeRoot: __dirname, version: JDLENS_VERSION });
