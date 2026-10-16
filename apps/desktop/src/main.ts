import { app } from 'electron';
import { join } from 'node:path';
import { runDesktop } from './desktop.js';
declare const JDLENS_VERSION: string;
// Production paths and identity are never controlled by inherited env/CLI.
void runDesktop({ runtimeRoot: join(process.resourcesPath, 'runtime'), appData: app.getPath('appData'), codeRoot: __dirname, version: JDLENS_VERSION });
