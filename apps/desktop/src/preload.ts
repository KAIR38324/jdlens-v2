import { contextBridge, ipcRenderer } from 'electron';
const invoke = async (operation: 'protect' | 'unprotect', value: string) => {
    try {
        return await ipcRenderer.invoke(`jdlens:secret:${operation}`, value);
    }
    catch {
        return { ok: false, code: operation === 'protect' ? 'SECRET_ENCRYPT_FAILED' : 'SECRET_DECRYPT_FAILED' };
    }
};
contextBridge.exposeInMainWorld('jdlensDesktop', Object.freeze({ version: 1, protect: (value: string) => invoke('protect', value), unprotect: (value: string) => invoke('unprotect', value) }));
