import http from 'node:http';
import net from 'node:net';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { watchParent } from './service-parent.js';
const parent = process.parentPort;
let owned: http.Server | undefined, stopping = false;
async function stop() { if (stopping)
    return; stopping = true; owned?.closeAllConnections(); owned?.close(); process.exit(0); }
parent.on('message', (event) => {
    const message = event.data as {
        type?: string;
        root?: string;
        parentPid?: number;
    };
    if (message.type === 'stop') {
        void stop();
        return;
    }
    if (message.type !== 'start' || typeof message.root !== 'string' || !Number.isInteger(message.parentPid))
        return;
    watchParent(message.parentPid!, () => void stop());
    // Observe the owned HTTP server's actual bind using Node's public API. The
    // original generated Next server is retained; no Next private API is used.
    const original = net.Server.prototype.listen;
    net.Server.prototype.listen = function (this: net.Server, ...args: Parameters<typeof original>) {
        if (this instanceof http.Server && !owned) {
            owned = this; // eslint-disable-line @typescript-eslint/no-this-alias -- retain the actual owned server for shutdown
            net.Server.prototype.listen = original;
            this.once('listening', () => { const address = this.address(); if (address && typeof address === 'object')
                parent.postMessage({ type: 'ready', pid: process.pid, port: address.port }); });
            // Bind directly to port 0. There is no reserve/release race or connection
            // to an unknown listener; the kernel selects this process's private port.
            return original.call(this, { port: 0, host: '127.0.0.1' });
        }
        return Reflect.apply(original, this, args);
    } as typeof original;
    process.env.HOSTNAME = '127.0.0.1';
    process.env.PORT = '31874';
    void import(pathToFileURL(join(message.root, 'web/apps/web/server.js')).href).catch(() => { parent.postMessage({ type: 'failed', code: 'DESKTOP_WEB_FAILED' }); process.exit(1); });
});
