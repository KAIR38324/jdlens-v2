/**
 * sweep alarm 的幂等维护（M5-FE-A02）：alarm 只在 onInstalled 创建不可靠
 * （浏览器更新/崩溃/策略清理后可能丢失）。BG 初始化与 runtime.onStartup
 * 都调用本模块：缺失则重建（多次初始化不产生第二个 alarm），并且立即
 * 执行一次 sweepExpired，过期正文不等待下一个周期。
 */

export const SWEEP_ALARM_NAME = "jdlens-handoff-sweep";
export const SWEEP_PERIOD_MINUTES = 1;

export interface AlarmsLike {
  get(name: string): Promise<unknown | undefined>;
  create(name: string, alarmInfo: { periodInMinutes: number }): Promise<unknown>;
}

/** 缺失才创建；返回本次是否新建。幂等：重复调用不产生失控 alarm。 */
export async function ensureSweepAlarm(alarms: AlarmsLike): Promise<boolean> {
  const existing = await alarms.get(SWEEP_ALARM_NAME);
  if (existing) return false;
  await alarms.create(SWEEP_ALARM_NAME, { periodInMinutes: SWEEP_PERIOD_MINUTES });
  return true;
}

export interface StartupMaintenanceDeps {
  alarms: AlarmsLike;
  sweep: () => Promise<unknown>;
  /** 可选的 CSW 注册同步（BG 传入；测试可省略）。 */
  syncContentScript?: () => Promise<unknown>;
}

/**
 * 启动维护：核对/重建 sweep alarm → 立即 sweep → 同步 CSW 注册。
 * 在 defineBackground 主体、onInstalled、onStartup 三处幂等调用。
 */
export async function runStartupMaintenance(deps: StartupMaintenanceDeps): Promise<void> {
  await ensureSweepAlarm(deps.alarms);
  await deps.sweep();
  await deps.syncContentScript?.();
}
