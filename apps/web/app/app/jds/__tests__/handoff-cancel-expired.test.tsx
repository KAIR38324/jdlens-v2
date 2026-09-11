// @vitest-environment jsdom
/**
 * M5-FE-A02-E1 页面级回归：deliver 后过期再点「取消」——
 * - 仍向 BG 发送带原 handoffId/nonce 的 handoff-cancel（不做本地 TTL 拦截）；
 * - 只有收到匹配 handoffId+nonce+outcome 的 BG 终局 ack（expired）后，页面
 *   才可显示「扩展侧的内容已清除」；
 * - ack 不到达时必须显示状态未知/将自动清理，不得声称已清除；
 * - 全过程 JD 库始终为零。
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BusinessGateway } from "@jdlens/local-data";
import bossCapture from "../../../../../../packages/contracts/fixtures/v2/extensions/boss.capture.json";
import { ToastProvider } from "../../../app/_components/Toast";
import { HandoffClient } from "../handoff/_components/HandoffClient";

const HANDOFF_ID = "55555555-5555-4555-8555-555555555555";
const NONCE = "0123456789abcdef0123456789abcdef";

/** cancel 路径不触达 gateway；stub 仅用于断言「JD 库始终为零」。 */
function makeGatewayStub() {
  const calls = { create: [] as unknown[] };
  const gateway = {
    create: async (_collection: string, entity: unknown) => {
      calls.create.push(entity);
      return { status: "created" as const, entity };
    },
  };
  return { gateway: gateway as unknown as BusinessGateway, calls };
}

/** 以 CSW 身份向页面投递消息（jsdom 构造器未必带 origin/source，显式补齐）。 */
function dispatchFromCsw(data: unknown) {
  const event = new MessageEvent("message", { data });
  Object.defineProperty(event, "origin", { value: window.location.origin });
  Object.defineProperty(event, "source", { value: window });
  window.dispatchEvent(event);
}

let postMessageSpy: ReturnType<typeof vi.spyOn>;

function postsOfKind(kind: string) {
  return postMessageSpy.mock.calls.filter(
    (call) => (call[0] as { kind?: string }).kind === kind,
  );
}

/** 挂载 → 捕获 ready 的 challenge → 回投递 deliver（短 TTL），进入确认页。 */
async function renderDelivered(expiresInMs: number) {
  const stub = makeGatewayStub();
  render(
    <ToastProvider>
      <HandoffClient handoffId={HANDOFF_ID} gateway={stub.gateway} ackTimeoutMs={30} />
    </ToastProvider>,
  );
  const ready = postsOfKind("handoff-ready").at(-1);
  expect(ready).toBeTruthy();
  const challenge = (ready![0] as { challenge: string }).challenge;
  dispatchFromCsw({
    source: "jdlens-extension",
    version: 1,
    kind: "handoff-deliver",
    handoffId: HANDOFF_ID,
    challenge,
    nonce: NONCE,
    expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
    payload: structuredClone(bossCapture),
  });
  await screen.findByRole("button", { name: "取消" });
  return stub;
}

function finalAckExpired() {
  dispatchFromCsw({
    source: "jdlens-extension",
    version: 1,
    kind: "handoff-final-ack",
    handoffId: HANDOFF_ID,
    nonce: NONCE,
    outcome: "cancel",
    ok: false,
    error: "expired",
  });
}

beforeEach(() => {
  postMessageSpy = vi.spyOn(window, "postMessage");
});

afterEach(() => {
  cleanup();
  postMessageSpy.mockRestore();
});

describe("M5-FE-A02-E1：deliver 后过期的取消", () => {
  it("过期后点取消仍发送 handoff-cancel；收到 BG expired ack 后才显示已清除；JD 库为零", async () => {
    const stub = await renderDelivered(80);
    await new Promise((resolve) => setTimeout(resolve, 120)); // 推进真实时钟越过 expiresAt
    postMessageSpy.mockClear();

    fireEvent.click(screen.getByRole("button", { name: "取消" }));

    // 确实发出了带原 handoffId/nonce 的 cleanup 请求（本地未拦截）。
    const cancelPosts = postsOfKind("handoff-cancel");
    expect(cancelPosts).toHaveLength(1);
    expect(cancelPosts[0]![0]).toMatchObject({ handoffId: HANDOFF_ID, nonce: NONCE });

    // ack 未到达前：不得声称已清除。
    expect(screen.queryByText(/扩展侧的内容已清除/)).toBeNull();

    // BG 物理清除并写墓碑后回 expired 终局 ack → 页面确认已清除。
    finalAckExpired();
    await screen.findByText(/已通知扩展取消本次交接，扩展侧的内容已清除/);
    expect(stub.calls.create).toHaveLength(0); // JD 库始终为零
  });

  it("过期 cancel 无 ack：显示状态未知/将自动清理，不得声称已清除；JD 库为零", async () => {
    const stub = await renderDelivered(80);
    await new Promise((resolve) => setTimeout(resolve, 120));
    postMessageSpy.mockClear();

    fireEvent.click(screen.getByRole("button", { name: "取消" }));

    // ack 始终不到达（ackTimeoutMs=30 × 3 次尝试后收敛 ack-timeout）。
    await screen.findByText(/已发送取消请求，但未收到扩展侧的清除确认/);
    expect(screen.queryByText(/扩展侧的内容已清除/)).toBeNull();
    await waitFor(() => {
      expect(postsOfKind("handoff-cancel")).toHaveLength(3); // 首发 + 2 次重发
    });
    expect(stub.calls.create).toHaveLength(0);
  });
});
