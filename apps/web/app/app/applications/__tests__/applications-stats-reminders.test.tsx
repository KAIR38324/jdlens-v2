// @vitest-environment jsdom
/**
 * F10-AC05 统计视图：口径说明 + 样本量 + 小样本提示 + 空数据说明；
 * 提醒：加载后补算（逾期/今日待办等），面板按类别分组展示并可跳转详情。
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BusinessGateway } from "@jdlens/local-data";
import { ToastProvider } from "../../_components/Toast";
import { ApplicationsClient } from "../_components/ApplicationsClient";
import { makeApp, makeGatewayStub } from "./stub-gateway";

// 模拟真实路由：replace 会更新 URL（useSearchParams 据此读取），否则本地
// 状态会被 URL 同步效应立即回滚。
const navigation = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), search: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: navigation.push,
    replace: (url: string, _options?: unknown) => {
      navigation.replace(url);
      navigation.search = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
    },
  }),
  useSearchParams: () => new URLSearchParams(navigation.search),
  usePathname: () => "/app/applications",
}));

beforeEach(() => {
  navigation.search = "";
});
afterEach(cleanup);

function renderClient(gateway: BusinessGateway) {
  return render(
    <ToastProvider>
      <ApplicationsClient gateway={gateway} />
    </ToastProvider>,
  );
}

describe("F10-AC05 统计口径与样本量", () => {
  it("小样本：每个区块展示口径、样本量与「不作强结论」提示", async () => {
    const apps = [
      makeApp({ company: "甲公司", position: "前端", status: "applied", source: "BOSS" }),
      makeApp({ company: "乙公司", position: "后端", status: "interview", source: "BOSS" }),
      makeApp({ company: "丙公司", position: "测试", status: "offer", source: "内推" }),
    ];
    const { gateway } = makeGatewayStub({ applications: apps });
    renderClient(gateway);

    await screen.findAllByText("甲公司");
    fireEvent.click(screen.getByRole("tab", { name: "统计" }));

    // 口径文本随数据展示。
    await screen.findByText(/漏斗：曾到达该阶段或其后任一阶段/);
    screen.getByText(/渠道转化：回复=曾进入笔试\/面试\/Offer\/未通过/);
    // 样本量如实（3 < LOW_SAMPLE_THRESHOLD）。
    expect(screen.getAllByText("样本量 3").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/样本量过小，不作强结论/).length).toBeGreaterThan(0);
    // 渠道表带分母。
    // 渠道表带分母：BOSS 1/2 回复、内推 1/1。
    const cellWith = (text: string) =>
      screen.getAllByText((_, el) => el?.tagName === "TD" && el.textContent === text).length;
    expect(cellWith("1/2（50%）")).toBeGreaterThan(0);
    expect(cellWith("1/1（100%）")).toBeGreaterThan(0);
  });

  it("空集合：展示空数据说明", async () => {
    const { gateway } = makeGatewayStub({ applications: [] });
    renderClient(gateway);

    fireEvent.click(await screen.findByRole("tab", { name: "统计" }));
    await screen.findByText("当前筛选下没有投递，漏斗为空。");
    screen.getByText("近 12 周没有投递或事件，趋势为空。");
    expect(screen.getAllByText("样本量 0").length).toBeGreaterThan(0);
  });
});

describe("F10 提醒", () => {
  it("opens the existing populated reminder panel from the overview handoff", async () => {
    navigation.search = "reminders=1";
    const overdue = makeApp({ company: "甲公司", position: "前端", status: "applied" });
    overdue.application.nextStepAt = "2000-01-01T09:00:00.000Z";
    overdue.application.nextStepType = "interview";
    const { gateway } = makeGatewayStub({ applications: [overdue] });
    renderClient(gateway);
    const dialog = await screen.findByRole("dialog", { name: "投递提醒" });
    expect(dialog.textContent).toContain("已逾期：甲公司 · 前端");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "投递提醒" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /提醒 2/ }));
  });
  it("逾期的下一步在加载后补算为提醒，点击可打开详情", async () => {
    const overdue = makeApp({
      company: "甲公司",
      position: "前端",
      status: "applied",
    });
    overdue.application.nextStepAt = "2020-01-01T09:00:00.000Z";
    overdue.application.nextStepType = "interview";
    const { gateway } = makeGatewayStub({ applications: [overdue] });
    renderClient(gateway);

    await screen.findAllByText("甲公司");
    fireEvent.click(screen.getByRole("button", { name: /提醒/ }));

    await screen.findByText(/已逾期：甲公司 · 前端/);
    screen.getByText("已逾期");
    fireEvent.click(screen.getByText(/已逾期：甲公司 · 前端/));
    // 点击提醒条目 → 打开详情侧栏。
    await screen.findByLabelText("投递详情：甲公司");
  });
});
