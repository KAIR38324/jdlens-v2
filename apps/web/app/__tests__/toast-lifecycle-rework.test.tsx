// @vitest-environment jsdom
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider, useToast, type ToastOptions } from "../app/_components/Toast";

function Controls({ options }: { options: ToastOptions[] }) {
  const toast = useToast();
  return options.map((option, index) => (
    <button key={index} type="button" onClick={() => toast(option)}>
      显示通知 {index + 1}
    </button>
  ));
}

function mount(options: ToastOptions[]) {
  return render(<ToastProvider><Controls options={options} /></ToastProvider>);
}

function show(index = 1) {
  fireEvent.click(screen.getByRole("button", { name: `显示通知 ${index}` }));
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  // Restore the clock even on the pre-fix failing run, after each assertion.
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe("Toast Provider owned timer lifecycle", () => {
  it("pauses undo while it has pointer or keyboard attention, then uses only the remaining time", () => {
    mount([{ message: "已归档", action: { label: "撤销", onClick: vi.fn() } }]);
    show();
    act(() => vi.advanceTimersByTime(6000));
    const status = screen.getByRole("status");
    const undo = screen.getByRole("button", { name: "撤销" });
    fireEvent.pointerEnter(status);
    fireEvent.focus(undo);
    fireEvent.pointerLeave(status);
    act(() => vi.advanceTimersByTime(10000));
    expect(screen.getByText("已归档")).toBeTruthy();
    fireEvent.blur(undo);
    act(() => vi.advanceTimersByTime(1999));
    expect(screen.getByText("已归档")).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("已归档")).toBeNull();
  });

  it("merges identical feedback while preserving distinct undo actions", () => {
    const undo = vi.fn();
    render(<ToastProvider defaultDuration={3300}><Controls options={[
      { message: "保存成功" },
      { message: "已归档", action: { label: "撤销", onClick: undo } },
    ]} /></ToastProvider>);
    show(); show();
    expect(screen.getAllByText("保存成功")).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(1);
    show(2); show(2);
    act(() => vi.advanceTimersByTime(3300));
    expect(screen.queryByText("保存成功")).toBeNull();
    expect(screen.getAllByRole("button", { name: "撤销" })).toHaveLength(2);
    expect(undo).not.toHaveBeenCalled();
  });

  it("cancels every pending timed notification on unmount", () => {
    const view = mount([
      { message: "普通通知" },
      { message: "撤销通知", action: { label: "撤销", onClick: vi.fn() } },
      { message: "持久通知", durationMs: 0 },
    ]);
    show(1); show(2); show(3);
    expect(vi.getTimerCount()).toBe(2);
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("manual close releases only that notification's timer without invoking its action", () => {
    const undo = vi.fn();
    mount([
      { message: "手动关闭", action: { label: "撤销", onClick: undo } },
      { message: "仍在显示" },
    ]);
    show(1); show(2);
    fireEvent.click(within(screen.getByText("手动关闭").closest('[role="status"]') as HTMLElement)
      .getByRole("button", { name: "关闭通知" }));
    expect(screen.queryByText("手动关闭")).toBeNull();
    expect(undo).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(1);
    act(() => vi.advanceTimersByTime(3999));
    expect(screen.getByText("仍在显示")).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("仍在显示")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps undo available for 7999ms and releases its timer after the action runs once", () => {
    const undo = vi.fn();
    mount([{ message: "可撤销", action: { label: "撤销", onClick: undo } }]);
    show();
    act(() => vi.advanceTimersByTime(7999));
    fireEvent.click(screen.getByRole("button", { name: "撤销" }));
    expect(undo).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("可撤销")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    act(() => vi.advanceTimersByTime(1));
    expect(undo).toHaveBeenCalledTimes(1);
  });

  it("retains the ordinary 4000ms default lifetime", () => {
    mount([{ message: "默认四秒" }]);
    show();
    act(() => vi.advanceTimersByTime(3999));
    expect(screen.getByText("默认四秒")).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("默认四秒")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("retains the 8000ms action lifetime without automatically invoking undo", () => {
    const undo = vi.fn();
    mount([{ message: "八秒超时", action: { label: "撤销", onClick: undo } }]);
    show();
    act(() => vi.advanceTimersByTime(7999));
    expect(screen.getByRole("button", { name: "撤销" })).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("八秒超时")).toBeNull();
    expect(undo).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps duration zero persistent until explicitly closed and schedules no timer", () => {
    mount([{ message: "持续显示", durationMs: 0 }]);
    show();
    expect(vi.getTimerCount()).toBe(0);
    act(() => vi.advanceTimersByTime(20000));
    expect(screen.getByText("持续显示")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "关闭通知" }));
    expect(screen.queryByText("持续显示")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("respects an explicit positive duration", () => {
    mount([{ message: "自定义时间", durationMs: 1250 }]);
    show();
    act(() => vi.advanceTimersByTime(1249));
    expect(screen.getByText("自定义时间")).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("自定义时间")).toBeNull();
  });

  it("preserves four visible notifications and status/alert presentation", () => {
    mount([
      { message: "最旧" }, { message: "信息", tone: "info" },
      { message: "成功", tone: "success" }, { message: "错误", tone: "danger" },
      { message: "最新" },
    ]);
    for (let index = 1; index <= 5; index += 1) show(index);
    expect(screen.queryByText("最旧")).toBeNull();
    expect(screen.getAllByRole("status")).toHaveLength(3);
    const danger = screen.getByRole("alert");
    expect(danger.textContent).toContain("错误");
    expect(danger.getAttribute("data-tone")).toBe("danger");
    expect(danger.classList.contains("jd-toast")).toBe(true);
    expect(screen.getByText("成功").closest('[role="status"]')?.getAttribute("data-tone")).toBe("success");
    expect(screen.getAllByRole("button", { name: "关闭通知" })).toHaveLength(4);
  });

  it("unmounting one Provider leaves the other Provider's timer and notification intact", () => {
    const first = mount([{ message: "第一个 Provider" }]);
    const second = mount([{ message: "第二个 Provider" }]);
    fireEvent.click(within(first.container).getByRole("button", { name: "显示通知 1" }));
    fireEvent.click(within(second.container).getByRole("button", { name: "显示通知 1" }));
    expect(vi.getTimerCount()).toBe(2);
    first.unmount();
    expect(vi.getTimerCount()).toBe(1);
    expect(screen.getByText("第二个 Provider")).toBeTruthy();
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.queryByText("第二个 Provider")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("owns timers correctly after React StrictMode effect replay", () => {
    const view = render(
      <StrictMode><ToastProvider><Controls options={[{ message: "严格模式通知" }]} /></ToastProvider></StrictMode>,
    );
    show();
    expect(screen.getByText("严格模式通知")).toBeTruthy();
    expect(vi.getTimerCount()).toBe(1);
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
