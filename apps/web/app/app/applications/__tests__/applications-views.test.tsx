// @vitest-environment jsdom
/**
 * F10-AC01（四个视图共用一份共享查询，切换视图不改变记录集）与
 * F10-AC02（看板拖拽 == 表格行内编辑 == 详情编辑：同一条 changeApplicationStatus
 * 命令路径，事件语义一致）行为测试；含 CAS 冲突提示与撤销补偿事件。
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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

describe("F10-AC01 共享查询跨视图一致", () => {
  it("搜索筛选后切换 表格/看板/统计，记录集不变", async () => {
    const a = makeApp({ company: "甲公司", position: "前端", status: "applied" });
    const b = makeApp({ company: "乙公司", position: "后端", status: "interview" });
    const { gateway } = makeGatewayStub({ applications: [a, b] });
    renderClient(gateway);

    await screen.findAllByText("甲公司");
    fireEvent.change(screen.getByLabelText("搜索投递"), { target: { value: "甲公司" } });

    // 表格：只有甲公司。
    await waitFor(() => expect(screen.getAllByText("甲公司").length).toBeGreaterThan(0));
    expect(screen.queryByText("乙公司")).toBeNull();

    // 看板：同样的记录集（甲公司在「已投递」列，乙公司不出现）。
    fireEvent.click(screen.getByRole("tab", { name: "看板" }));
    await screen.findAllByText("甲公司");
    expect(screen.queryByText("乙公司")).toBeNull();
    expect(screen.getByLabelText("看板列：已投递")).toBeTruthy();

    // 统计：样本量如实等于过滤后集合大小（1）。
    fireEvent.click(screen.getByRole("tab", { name: "统计" }));
    await screen.findAllByText("样本量 1");

    // 回到表格：记录集依旧不变。
    fireEvent.click(screen.getByRole("tab", { name: "表格" }));
    await screen.findAllByText("甲公司");
    expect(screen.queryByText("乙公司")).toBeNull();
  });
});

describe("F10-AC02 三条入口同一状态命令路径", () => {
  it("表格行内编辑产生 status_changed 事件", async () => {
    const a = makeApp({ company: "甲公司", position: "前端", status: "applied" });
    const { gateway, calls } = makeGatewayStub({ applications: [a] });
    renderClient(gateway);

    await screen.findAllByText("甲公司");
    const [statusSelect] = screen.getAllByLabelText("状态：甲公司");
    fireEvent.change(statusSelect!, { target: { value: "interview" } });

    await waitFor(() => expect(calls.updateWithEvent.length).toBe(1));
    const call = calls.updateWithEvent[0]!;
    expect(call.application.status).toBe("interview");
    expect(call.event?.type).toBe("status_changed");
    expect(call.event?.fromStatus).toBe("applied");
    expect(call.event?.toStatus).toBe("interview");
    expect(call.event?.title).toBe("已投递 → 面试");
  });

  it("看板拖拽执行同一命令（同语义事件）", async () => {
    const a = makeApp({ company: "甲公司", position: "前端", status: "applied" });
    const { gateway, calls } = makeGatewayStub({ applications: [a] });
    renderClient(gateway);

    await screen.findAllByText("甲公司");
    fireEvent.click(screen.getByRole("tab", { name: "看板" }));
    const column = await screen.findByLabelText("看板列：面试");
    fireEvent.drop(column, { dataTransfer: { getData: () => a.application.meta.id } });

    await waitFor(() => expect(calls.updateWithEvent.length).toBe(1));
    const call = calls.updateWithEvent[0]!;
    expect(call.application.status).toBe("interview");
    expect(call.event?.type).toBe("status_changed");
    expect(call.event?.title).toBe("已投递 → 面试");
  });

  it("看板键盘等价（Ctrl+→）与拖拽同路径；同列拒绝并提示", async () => {
    const a = makeApp({ company: "甲公司", position: "前端", status: "applied" });
    const { gateway, calls } = makeGatewayStub({ applications: [a] });
    renderClient(gateway);

    await screen.findAllByText("甲公司");
    fireEvent.click(screen.getByRole("tab", { name: "看板" }));
    const card = await screen.findByLabelText("投递卡片：甲公司 前端");
    fireEvent.keyDown(card, { key: "ArrowRight", ctrlKey: true });

    await waitFor(() => expect(calls.updateWithEvent.length).toBe(1));
    expect(calls.updateWithEvent[0]!.event?.type).toBe("status_changed");

    // 同列拖拽：拒绝，无新增写入，出现内联提示。
    const column = screen.getByLabelText("看板列：笔试/测评");
    fireEvent.drop(column, { dataTransfer: { getData: () => a.application.meta.id } });
    await screen.findAllByText("已在该列");
    expect(calls.updateWithEvent.length).toBe(1);
  });

  it("详情侧栏状态编辑走同一命令路径", async () => {
    const a = makeApp({ company: "甲公司", position: "前端", status: "applied" });
    const { gateway, calls } = makeGatewayStub({ applications: [a] });
    renderClient(gateway);

    await screen.findAllByText("甲公司");
    const [openButton] = screen.getAllByLabelText("打开详情：甲公司");
    fireEvent.click(openButton!);
    const select = await screen.findByLabelText("详情状态");
    fireEvent.change(select, { target: { value: "offer" } });

    await waitFor(() => expect(calls.updateWithEvent.length).toBe(1));
    const call = calls.updateWithEvent[0]!;
    expect(call.event?.type).toBe("status_changed");
    expect(call.event?.toStatus).toBe("offer");
  });

  it("撤销 toast 触发补偿状态变更事件（不删除审计事件）", async () => {
    const a = makeApp({ company: "甲公司", position: "前端", status: "applied" });
    const { gateway, calls } = makeGatewayStub({ applications: [a] });
    renderClient(gateway);

    await screen.findAllByText("甲公司");
    const [statusSelect] = screen.getAllByLabelText("状态：甲公司");
    fireEvent.change(statusSelect!, { target: { value: "interview" } });
    await waitFor(() => expect(calls.updateWithEvent.length).toBe(1));

    fireEvent.click(await screen.findByRole("button", { name: "撤销" }));
    await waitFor(() => expect(calls.updateWithEvent.length).toBe(2));
    const undo = calls.updateWithEvent[1]!;
    expect(undo.event?.type).toBe("status_changed");
    expect(undo.event?.toStatus).toBe("applied");
    expect(undo.event?.note).toContain("撤销");
  });

  it("CAS 冲突：如实提示且不落库", async () => {
    const a = makeApp({ company: "甲公司", position: "前端", status: "applied" });
    const { gateway, calls, bumpRevision, apps } = makeGatewayStub({ applications: [a] });
    renderClient(gateway);

    await screen.findAllByText("甲公司");
    bumpRevision(a.application.meta.id);
    const [statusSelect] = screen.getAllByLabelText("状态：甲公司");
    fireEvent.change(statusSelect!, { target: { value: "interview" } });

    await screen.findByText(/操作冲突：这条投递已在别处被修改/);
    expect(calls.updateWithEvent.length).toBe(1);
    // 冲突零写入：stub 中存储的行保持原状态。
    expect(apps.get(a.application.meta.id)!.status).toBe("applied");
  });
});


it("URL 入口取消后焦点回到可见新增投递按钮", async () => {
  navigation.search = "fromJd=missing";
  window.history.replaceState(null, "", "/app/applications?fromJd=missing");
  const { gateway } = makeGatewayStub({});
  renderClient(gateway);
  await screen.findByRole("dialog", { name: "新增投递" });
  fireEvent.keyDown(document, { key: "Escape" });
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "新增投递" })));
  expect(new URL(window.location.href).searchParams.has("fromJd")).toBe(false);
});
