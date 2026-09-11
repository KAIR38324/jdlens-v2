/**
 * F08 扩展交接接收页 E2E（M5）：模拟 CSW 的 postMessage 应答，验证第二次
 * 确认页的全生命周期（ADR §4）。
 *
 * 机制：addInitScript 在页面脚本之前安装 message 监听，捕获 PAGE 出站信封
 * （ready/accept/cancel）；测试拿到 ready 的 challenge 后用 page.evaluate
 * 从页面上下文 postMessage 回 deliver/unavailable —— event.source === window
 * 且 origin 同源，与真实 CSW 应答走完全相同的校验路径。
 *
 * 覆盖：
 * 1. deliver → 第二次确认（可编辑标题）→ 保存 → accept 信封 → 终局 ack 后
 *    才展示完成态 + IndexedDB 落库（sourceType=extension、编辑后标题、
 *    sourceUrl/rawText 一致）（M5-FE-A01）；
 * 2. unavailable(consumed)（重放/已消费）→ 诚实提示，零写入；
 * 3. 取消 → cancel 信封携带 deliver nonce → cancel ack 后展示已取消，零写入；
 * 4. 过期 deliver → fail-closed 安全校验错误，零写入；
 * 5. 非法 handoffId → 链接无效错误页；
 * 6. accept 被扩展确定性拒绝（expired）→ 刚创建的 JD 回滚删除（M5-FE-A01）。
 */
import { expect, test, type Page } from "@playwright/test";
import { watchConsoleErrors } from "./helpers";

interface CapturePayloadStub {
  captureId: string;
  capturedAt: string;
  sourceUrl: string;
  sourceType: string;
  adapterId: string | null;
  title: string;
  company: string;
  location: string | null;
  rawText: string;
  userConfirmed: true;
}

function makePayload(overrides: Partial<CapturePayloadStub> = {}): CapturePayloadStub {
  return {
    captureId: crypto.randomUUID(),
    capturedAt: "2026-08-10T08:00:00.000Z",
    sourceUrl: "https://www.zhipin.com/job_detail/e2e-handoff.html",
    sourceType: "site-adapter",
    adapterId: "boss",
    title: "高级前端工程师",
    company: "合成科技",
    location: "上海",
    rawText: "岗位职责：负责前端架构设计与性能优化。\n任职要求：五年以上经验。",
    userConfirmed: true,
    ...overrides,
  };
}

/** 安装出站信封捕获（必须在页面脚本运行前）。 */
async function installEnvelopeTap(page: Page) {
  await page.addInitScript(() => {
    const log: unknown[] = [];
    (window as unknown as { __handoffOut: unknown[] }).__handoffOut = log;
    window.addEventListener("message", (event) => {
      const data = event.data as { source?: string; kind?: string } | null;
      if (data && data.source === "jdlens-extension" && typeof data.kind === "string") {
        log.push(data);
      }
    });
  });
}

interface OutEnvelope {
  kind: string;
  handoffId: string;
  challenge?: string;
  nonce?: string;
}

async function outgoingEnvelopes(page: Page): Promise<OutEnvelope[]> {
  return page.evaluate(() => (window as unknown as { __handoffOut: OutEnvelope[] }).__handoffOut);
}

/** 等页面广播 ready，返回本次 challenge。 */
async function awaitChallenge(page: Page, handoffId: string): Promise<string> {
  await expect
    .poll(async () => {
      const envelopes = await outgoingEnvelopes(page);
      return envelopes.find((m) => m.kind === "handoff-ready" && m.handoffId === handoffId)
        ?.challenge;
    })
    .toBeTruthy();
  const envelopes = await outgoingEnvelopes(page);
  return envelopes.find((m) => m.kind === "handoff-ready" && m.handoffId === handoffId)!
    .challenge!;
}

/** 从页面上下文回 deliver（与 CSW 应答同一校验路径）。 */
async function postDeliver(
  page: Page,
  options: { handoffId: string; challenge: string; nonce?: string; expiresAt?: string; payload: CapturePayloadStub },
) {
  await page.evaluate((opts) => {
    window.postMessage(
      {
        source: "jdlens-extension",
        version: 1,
        kind: "handoff-deliver",
        handoffId: opts.handoffId,
        challenge: opts.challenge,
        nonce: opts.nonce ?? "ab".repeat(16),
        expiresAt: opts.expiresAt ?? new Date(Date.now() + 5 * 60_000).toISOString(),
        payload: opts.payload,
      },
      window.location.origin,
    );
  }, options);
}

async function postUnavailable(
  page: Page,
  options: { handoffId: string; challenge: string; reason: string },
) {
  await page.evaluate((opts) => {
    window.postMessage(
      {
        source: "jdlens-extension",
        version: 1,
        kind: "handoff-unavailable",
        handoffId: opts.handoffId,
        challenge: opts.challenge,
        reason: opts.reason,
      },
      window.location.origin,
    );
  }, options);
}

/** 模拟 CSW 回传 BG 终局 ack（M5-FE-A01）。 */
async function postFinalAck(
  page: Page,
  options: { handoffId: string; nonce: string; outcome: "accept" | "cancel"; ok: boolean; error?: string },
) {
  await page.evaluate((opts) => {
    window.postMessage(
      {
        source: "jdlens-extension",
        version: 1,
        kind: "handoff-final-ack",
        handoffId: opts.handoffId,
        nonce: opts.nonce,
        outcome: opts.outcome,
        ok: opts.ok,
        ...(opts.error ? { error: opts.error } : {}),
      },
      window.location.origin,
    );
  }, options);
}

/** 等页面发出指定 outcome 的终局信封，返回其 nonce。 */
async function awaitFinalEnvelope(
  page: Page,
  handoffId: string,
  kind: "handoff-accept" | "handoff-cancel",
): Promise<string> {
  await expect
    .poll(async () => {
      const envelopes = await outgoingEnvelopes(page);
      return envelopes.find((m) => m.kind === kind && m.handoffId === handoffId)?.nonce;
    })
    .toBeTruthy();
  const envelopes = await outgoingEnvelopes(page);
  return envelopes.find((m) => m.kind === kind && m.handoffId === handoffId)!.nonce!;
}

/** 读取业务库 jds 全部行（Dexie 平铺行形状：实体字段 + meta 字段顶层展开）。 */
async function readJdRows(page: Page): Promise<Record<string, unknown>[]> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      if (!db.objectStoreNames.contains("jds")) return [];
      return await new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const tx = db.transaction("jds", "readonly");
        const request = tx.objectStore("jds").getAll();
        request.onsuccess = () => resolve(request.result as Record<string, unknown>[]);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  });
}

test.describe("F08 扩展交接接收页", () => {
  test("deliver → 第二次确认 → 保存 → accept + IndexedDB 落库 sourceType=extension", async ({
    page,
  }) => {
    const consoleWatch = watchConsoleErrors(page);
    await installEnvelopeTap(page);
    const handoffId = crypto.randomUUID();
    await page.goto(`/app/jds/handoff?handoffId=${handoffId}`);

    const challenge = await awaitChallenge(page, handoffId);
    const payload = makePayload();
    await postDeliver(page, { handoffId, challenge, payload });

    // 第二次确认页：展示全文与来源，标题/公司可编辑。
    await expect(page.getByRole("button", { name: "保存到 JD 库" })).toBeVisible();
    await expect(page.getByText("岗位职责：负责前端架构设计与性能优化。")).toBeVisible();
    await expect(page.getByText("https://www.zhipin.com/job_detail/e2e-handoff.html")).toBeVisible();

    const titleInput = page.getByLabel(/岗位标题/);
    await titleInput.fill("高级前端工程师（已确认）");

    await page.getByRole("button", { name: "保存到 JD 库" }).click();

    // M5-FE-A01：页面等待终局 ack 才展示完成态 —— 模拟 CSW 回传 BG 确认。
    const acceptNonce = await awaitFinalEnvelope(page, handoffId, "handoff-accept");
    expect(acceptNonce).toBe("ab".repeat(16));
    await postFinalAck(page, { handoffId, nonce: acceptNonce, outcome: "accept", ok: true });
    await expect(page.getByRole("heading", { name: "交接完成" })).toBeVisible();

    // IndexedDB 真实落库。
    const rows = await readJdRows(page);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      title: "高级前端工程师（已确认）",
      company: "合成科技",
      location: "上海",
      sourceType: "extension",
      sourceUrl: "https://www.zhipin.com/job_detail/e2e-handoff.html",
      parseStatus: "raw",
    });
    expect(rows[0]!.rawText).toBe(payload.rawText);

    expect(consoleWatch.errors).toEqual([]);
  });

  test("unavailable(consumed)：重放交接被诚实拒绝，零写入", async ({ page }) => {
    await installEnvelopeTap(page);
    const handoffId = crypto.randomUUID();
    await page.goto(`/app/jds/handoff?handoffId=${handoffId}`);

    const challenge = await awaitChallenge(page, handoffId);
    await postUnavailable(page, { handoffId, challenge, reason: "consumed" });

    await expect(page.getByRole("heading", { name: "这次交接已被消费" })).toBeVisible();
    expect(await readJdRows(page)).toHaveLength(0);
  });

  test("取消交接：发送 cancel 信封且不产生任何 JD 记录", async ({ page }) => {
    await installEnvelopeTap(page);
    const handoffId = crypto.randomUUID();
    await page.goto(`/app/jds/handoff?handoffId=${handoffId}`);

    const challenge = await awaitChallenge(page, handoffId);
    await postDeliver(page, { handoffId, challenge, payload: makePayload() });
    await expect(page.getByRole("button", { name: "保存到 JD 库" })).toBeVisible();

    await page.getByRole("button", { name: "取消", exact: true }).click();
    const cancelNonce = await awaitFinalEnvelope(page, handoffId, "handoff-cancel");
    expect(cancelNonce).toBe("ab".repeat(16));
    await postFinalAck(page, { handoffId, nonce: cancelNonce, outcome: "cancel", ok: true });
    await expect(page.getByRole("heading", { name: "交接已取消" })).toBeVisible();

    expect(await readJdRows(page)).toHaveLength(0);
  });

  test("accept 被扩展确定性拒绝（expired）：刚创建的 JD 回滚删除，如实提示", async ({
    page,
  }) => {
    await installEnvelopeTap(page);
    const handoffId = crypto.randomUUID();
    await page.goto(`/app/jds/handoff?handoffId=${handoffId}`);

    const challenge = await awaitChallenge(page, handoffId);
    await postDeliver(page, { handoffId, challenge, payload: makePayload() });
    await expect(page.getByRole("button", { name: "保存到 JD 库" })).toBeVisible();
    await page.getByRole("button", { name: "保存到 JD 库" }).click();

    const nonce = await awaitFinalEnvelope(page, handoffId, "handoff-accept");
    await postFinalAck(page, { handoffId, nonce, outcome: "accept", ok: false, error: "expired" });

    await expect(page.getByRole("heading", { name: "交接已失效，未保存" })).toBeVisible();
    // 终局拒绝不得产生 JD：刚创建的行已回滚。
    expect(await readJdRows(page)).toHaveLength(0);
  });

  test("过期 deliver：fail-closed 拒绝，不展示内容也不落库", async ({ page }) => {
    await installEnvelopeTap(page);
    const handoffId = crypto.randomUUID();
    await page.goto(`/app/jds/handoff?handoffId=${handoffId}`);

    const challenge = await awaitChallenge(page, handoffId);
    await postDeliver(page, {
      handoffId,
      challenge,
      payload: makePayload(),
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
    });

    await expect(page.getByRole("heading", { name: "交接数据未通过安全校验" })).toBeVisible();
    // 内容未展示（fail closed）。
    await expect(page.getByText("合成科技")).toHaveCount(0);
    expect(await readJdRows(page)).toHaveLength(0);
  });

  test("非法 handoffId：链接无效错误页", async ({ page }) => {
    await page.goto("/app/jds/handoff?handoffId=not-a-uuid");
    await expect(page.getByRole("heading", { name: "交接链接无效" })).toBeVisible();
    expect(await readJdRows(page)).toHaveLength(0);
  });
});
