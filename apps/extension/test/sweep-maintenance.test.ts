/**
 * M5-FE-A02：sweep alarm 的幂等维护 —— 缺失重建、启动即扫除、多次初始化
 * 不产生失控 alarm。
 */
import { describe, expect, it, vi } from "vitest";
import {
  ensureSweepAlarm,
  runStartupMaintenance,
  SWEEP_ALARM_NAME,
  SWEEP_PERIOD_MINUTES,
  type AlarmsLike,
} from "../src/lib/sweep-maintenance";

function fakeAlarms(initial: Record<string, unknown> = {}) {
  const store = new Map<string, unknown>(Object.entries(initial));
  const calls = { get: 0, create: 0 };
  const alarms: AlarmsLike = {
    async get(name) {
      calls.get += 1;
      return store.get(name);
    },
    async create(name, info) {
      calls.create += 1;
      store.set(name, info);
    },
  };
  return { alarms, store, calls };
}

describe("ensureSweepAlarm（M5-FE-A02）", () => {
  it("alarm 缺失后启动自动重建（周期 1 分钟）", async () => {
    const { alarms, store, calls } = fakeAlarms();
    const created = await ensureSweepAlarm(alarms);
    expect(created).toBe(true);
    expect(calls.create).toBe(1);
    expect(store.get(SWEEP_ALARM_NAME)).toEqual({ periodInMinutes: SWEEP_PERIOD_MINUTES });
  });

  it("alarm 存在时不重建", async () => {
    const { alarms, calls } = fakeAlarms({ [SWEEP_ALARM_NAME]: { periodInMinutes: 1 } });
    expect(await ensureSweepAlarm(alarms)).toBe(false);
    expect(calls.create).toBe(0);
  });

  it("多次初始化不创建失控 alarm", async () => {
    const { alarms, calls } = fakeAlarms();
    await ensureSweepAlarm(alarms);
    await ensureSweepAlarm(alarms);
    await ensureSweepAlarm(alarms);
    expect(calls.create).toBe(1);
  });
});

describe("runStartupMaintenance（M5-FE-A02）", () => {
  it("启动即扫除过期正文（sweep 被立即调用）", async () => {
    const { alarms } = fakeAlarms();
    const sweep = vi.fn().mockResolvedValue({ expired: 2 });
    await runStartupMaintenance({ alarms, sweep });
    expect(sweep).toHaveBeenCalledTimes(1);
  });

  it("幂等：onInstalled 与 onStartup 重复触发只建一次 alarm、每次都 sweep", async () => {
    const { alarms, calls } = fakeAlarms();
    const sweep = vi.fn().mockResolvedValue({ expired: 0 });
    const sync = vi.fn().mockResolvedValue(undefined);
    // 模拟 BG 主体 + onInstalled + onStartup 三处调用。
    await runStartupMaintenance({ alarms, sweep, syncContentScript: sync });
    await runStartupMaintenance({ alarms, sweep, syncContentScript: sync });
    await runStartupMaintenance({ alarms, sweep, syncContentScript: sync });
    expect(calls.create).toBe(1);
    expect(sweep).toHaveBeenCalledTimes(3);
    expect(sync).toHaveBeenCalledTimes(3);
  });
});
