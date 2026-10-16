import type { EventEmitter } from 'node:events';
export type ChildHandle = EventEmitter & {
    pid: number | undefined;
    postMessage(message: unknown): void;
    kill(): boolean;
};
export type Ready = {
    type: 'ready';
    port: number;
    pid: number;
};
export function waitForReady(child: ChildHandle, timeoutMs = 30000): Promise<Ready> {
    return new Promise((resolve, reject) => {
        const cleanup = () => { clearTimeout(timer); child.removeListener('message', message); child.removeListener('exit', exit); };
        const fail = (code: string) => { cleanup(); reject(Error(code)); };
        const exit = () => fail('DESKTOP_SERVICE_EXITED');
        const message = (value: unknown) => {
            if (!value || typeof value !== 'object')
                return;
            const item = value as Partial<Ready> & {
                code?: string;
            };
            if (item.type === 'ready' && item.pid === child.pid && Number.isInteger(item.port) && item.port! > 0 && item.port! < 65536) {
                cleanup();
                resolve(item as Ready);
            }
            else if ((item as {
                type?: string;
            }).type === 'failed')
                fail(item.code === 'DESKTOP_PORT_IN_USE' ? 'DESKTOP_PORT_IN_USE' : 'DESKTOP_SERVICE_FAILED');
        };
        const timer = setTimeout(() => fail('DESKTOP_START_TIMEOUT'), timeoutMs);
        child.on('message', message);
        child.once('exit', exit);
    });
}
export async function stopChildren(children: readonly ChildHandle[], graceMs = 3000): Promise<void> {
    await Promise.all(children.map(child => new Promise<void>(resolve => {
        if (child.pid === undefined) {
            resolve();
            return;
        }
        let completed = false;
        const finish = () => { if (completed)
            return; completed = true; clearTimeout(timer); child.removeListener('exit', finish); resolve(); };
        child.once('exit', finish);
        const timer = setTimeout(() => { child.kill(); setTimeout(finish, 500).unref(); }, graceMs);
        try {
            child.postMessage({ type: 'stop' });
        }
        catch {
            child.kill();
        }
    })));
}
