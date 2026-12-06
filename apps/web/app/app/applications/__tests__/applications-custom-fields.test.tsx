// @vitest-environment jsdom
/**
 * F10-AC04 自定义字段删除：删除前影响面报告（受影响条数 + 样例值），确认后
 * 从所有投递剥离该键并移除定义。定义经 shared-query ViewConfig 行 cf.* 恢复。
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_APPLICATION_QUERY, serializeCustomFieldDefs, type CustomFieldDef } from "@jdlens/domain";
import { ToastProvider } from "../../_components/Toast";
import { ApplicationsClient } from "../_components/ApplicationsClient";
import { serializeSharedQuery } from "../_lib/view-config";
import { makeApp, makeGatewayStub, makeSharedQueryRow } from "./stub-gateway";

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

const ROUND: CustomFieldDef = { key: "round", label: "面试轮次", type: "select", options: ["一面", "二面"] };

describe("F10-AC04 自定义字段影响面与删除", () => {
  it("定义从 shared-query 行恢复；删除前报告影响面，确认后剥离取值", async () => {
    const withValue = makeApp({ company: "甲公司", position: "前端", customFields: { round: "一面" } });
    const withoutValue = makeApp({ company: "乙公司", position: "后端" });
    const sharedRow = makeSharedQueryRow(
      serializeSharedQuery(EMPTY_APPLICATION_QUERY, [ROUND]) as Record<string, string>,
    );
    const { gateway, apps, calls } = makeGatewayStub({
      applications: [withValue, withoutValue],
      viewConfigs: [sharedRow],
    });

    render(
      <ToastProvider>
        <ApplicationsClient gateway={gateway} />
      </ToastProvider>,
    );

    await screen.findAllByText("甲公司");
    fireEvent.click(screen.getByRole("button", { name: "投递设置" }));
    fireEvent.click(screen.getByRole("button", { name: "自定义字段" }));

    // 定义恢复：字段名出现在管理对话框中。
    const labelInput = await screen.findByLabelText("字段名称：面试轮次");
    expect((labelInput as HTMLInputElement).value).toBe("面试轮次");

    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    // 影响面报告：1/2 条受影响，含样例值；明示不可恢复。
    await screen.findByText(/影响面：1\/2 条投递填写了该字段/);
    screen.getByText(/样例值：一面/);
    screen.getByText(/不可恢复/);

    fireEvent.click(screen.getByRole("button", { name: "确认删除字段" }));

    // 剥离取值走逐条 CAS（updateApplicationWithEvent，事件为 null —— 非状态变更）。
    await waitFor(() => expect(calls.updateWithEvent.length).toBe(1));
    expect(calls.updateWithEvent[0]!.event).toBeNull();
    expect(calls.updateWithEvent[0]!.application.customFields["round"]).toBeUndefined();
    expect(apps.get(withValue.application.meta.id)!.customFields["round"]).toBeUndefined();
    // 未填写的投递不受影响。
    expect(apps.get(withoutValue.application.meta.id)!.customFields["round"]).toBeUndefined();
    // 定义已从对话框移除。
    await waitFor(() => expect(screen.queryByLabelText("字段名称：面试轮次")).toBeNull());
    await screen.findByText(/已删除字段并清理 1 条投递上的取值/);
  });

  it("新增字段出现在定义列表（序列化键符合 cf.* 约束）", async () => {
    const { gateway } = makeGatewayStub({ applications: [] });
    render(
      <ToastProvider>
        <ApplicationsClient gateway={gateway} />
      </ToastProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "投递设置" }));
    fireEvent.click(screen.getByRole("button", { name: "自定义字段" }));
    fireEvent.change(screen.getByLabelText("名称"), { target: { value: "期望薪资" } });
    fireEvent.click(screen.getByRole("button", { name: "添加" }));

    await screen.findByLabelText("字段名称：期望薪资");
    // 定义序列化符合冻结 filters 键约束。
    const serialized = serializeCustomFieldDefs([{ key: "field_1", label: "期望薪资", type: "number", options: [] }]);
    expect(Object.keys(serialized)).toEqual(["cf.field_1"]);
  });
});
