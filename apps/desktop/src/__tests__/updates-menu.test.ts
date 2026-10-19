import assert from 'node:assert/strict';
import test from 'node:test';
import { updateMenu } from '../updates/menu.js';
test('native menu exposes progress and cancellation without an apply or restart action', () => {
    let checks = 0, cancels = 0;
    const actions = { check() { checks++; }, cancel() { cancels++; } };
    const idle = updateMenu({ status: 'disabled', message: '此版本未配置在线更新', percent: 0 }, actions);
    assert.equal(idle[0]?.label, '此版本未配置在线更新'); idle[1]?.click?.(); assert.equal(checks, 1);
    const download = updateMenu({ status: 'downloading', message: '正在下载更新', percent: 42 }, actions);
    assert.equal(download[0]?.label, '正在下载更新（42%）'); assert.equal(download[1]?.enabled, false);
    download[2]?.click?.(); assert.equal(cancels, 1);
    assert.ok(download.every(item => !/安装|重启/u.test(item.label ?? '')));
});
