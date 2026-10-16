import assert from 'node:assert/strict';
import test from 'node:test';
import { EventEmitter } from 'node:events';
import { waitForReady, stopChildren } from '../lifecycle.js';
class Child extends EventEmitter {
    pid: number | undefined = 42;
    killed = 0;
    postMessage() { this.pid = undefined; this.emit('exit', 0); }
    kill() { this.killed++; this.pid = undefined; this.emit('exit', 1); return true; }
}
test('readiness only accepts a spawned owned process message, rejects early exit and is bounded', async () => {
    const child = new Child();
    const ready = waitForReady(child, 50);
    child.emit('message', { type: 'ready', port: 34000, pid: 999 });
    child.emit('message', { type: 'ready', port: 34000, pid: 42 });
    assert.deepEqual(await ready, { type: 'ready', port: 34000, pid: 42 });
    const failed = new Child();
    const waiting = waitForReady(failed, 50);
    failed.emit('exit', 1);
    await assert.rejects(waiting, /DESKTOP_SERVICE_EXITED/u);
    await assert.rejects(waitForReady(new Child(), 10), /DESKTOP_START_TIMEOUT/u);
});
test('shutdown is bounded and only controls the supplied child handles', async () => {
    const graceful = new Child(), stalled = new Child(), unknown = new Child();
    stalled.postMessage = () => { };
    await stopChildren([graceful, stalled], 10);
    assert.equal(graceful.killed, 0);
    assert.equal(stalled.killed, 1);
    assert.equal(unknown.killed, 0);
});
