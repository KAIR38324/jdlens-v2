import path from 'node:path';
export const APP_ID = 'io.jdlens.desktop';
export const PRODUCT_NAME = 'JDLens';
export const ORIGIN = 'http://127.0.0.1:31873';
export const PORT = 31873;
export const PARTITION = 'persist:jdlens-workbench-v2';
export function profileDirectory(appData: string): string { return path.join(appData, PRODUCT_NAME); }
