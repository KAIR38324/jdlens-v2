// @vitest-environment jsdom
import { startTransition, Suspense } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NavigationReads } from "../app/_components/NavigationReads";
import { OverviewPanel } from "../app/_components/OverviewPanel";

const local = vi.hoisted(() => ({
  path: "/app/help",
  list: vi.fn(async (_name: string) => []),
  getMeta: vi.fn(async (): Promise<unknown> => null),
}));
vi.mock("next/navigation", () => ({ usePathname: () => local.path }));
vi.mock("../app/_lib/runtime", () => ({ getBusinessGateway: () => local }));
vi.mock("../app/resumes/new/_lib/draft-storage", () => ({
  loadResumableDrafts: async () => ({ items: [] }),
}));

function workspace(path: string) {
  return (
    <Suspense fallback={<p>路由加载中</p>}>
      <NavigationReads>
        {path === "/app" ? <OverviewPanel /> : <h1>帮助</h1>}
      </NavigationReads>
    </Suspense>
  );
}

function mountHelp() {
  const { rerender } = render(workspace(local.path));
  return async (path: string) => {
    await act(async () => {
      local.path = path;
      startTransition(() => rerender(workspace(path)));
    });
  };
}

beforeEach(() => {
  local.path = "/app/help";
  vi.clearAllMocks();
});
afterEach(cleanup);

it("retains the previous screen for a fast read and refreshes on the next visit", async () => {
  let finish!: (value: unknown) => void;
  local.getMeta.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  const go = mountHelp();
  await go("/app");
  expect(screen.getByRole("heading", { name: "帮助" })).toBeTruthy();
  await act(async () => finish(null));
  expect(await screen.findByRole("heading", { name: "总览" })).toBeTruthy();
  expect(local.list.mock.calls.filter(([name]) => name === "resumes")).toHaveLength(1);
  await go("/app/help");
  await go("/app");
  expect(await screen.findByRole("heading", { name: "总览" })).toBeTruthy();
  expect(local.getMeta).toHaveBeenCalledTimes(2);
});

it("discards an interrupted read even when the user reselects the current path", async () => {
  let finish!: (value: unknown) => void;
  local.getMeta.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  const go = mountHelp();
  await go("/app");
  const link = document.createElement("a");
  link.href = "/app/help";
  link.onclick = event => event.preventDefault();
  document.body.append(link);
  fireEvent.click(link);
  link.remove();
  await go("/app/help");
  await act(async () => finish(null));
  await go("/app");
  expect(await screen.findByRole("heading", { name: "总览" })).toBeTruthy();
  expect(local.getMeta).toHaveBeenCalledTimes(2);
});

for (const leave of [false, true]) {
  it(`keeps the same screen through a slow read and ${leave ? "ignores a late result after leaving" : "commits the ready page once"}`, async () => {
    vi.useFakeTimers();
    try {
      let finish!: (value: unknown) => void;
      local.getMeta.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
      const go = mountHelp();
      const original = screen.getByRole("heading", { name: "帮助" });
      await go("/app");
      // Cross both the former skeleton deadline and the shell's progress delay.
      // The shell can show progress without replacing the committed content.
      for (const delta of [121, 100, 1000]) {
        await act(async () => { await vi.advanceTimersByTimeAsync(delta); });
        expect(screen.getByRole("heading", { name: "帮助" })).toBe(original);
        expect(screen.queryByText("路由加载中")).toBeNull();
        expect(screen.queryByText("正在读取本地数据…")).toBeNull();
        expect(local.getMeta).toHaveBeenCalledTimes(1);
      }
      if (leave) await go("/app/help");
      await act(async () => finish(null));
      expect(local.getMeta).toHaveBeenCalledTimes(1);
      expect(local.list.mock.calls.filter(([name]) => name === "resumes")).toHaveLength(1);
      if (leave) {
        expect(screen.getByRole("heading", { name: "帮助" })).toBe(original);
        expect(screen.queryByRole("heading", { name: "总览" })).toBeNull();
      } else {
        expect(screen.getByRole("heading", { name: "总览" })).toBeTruthy();
        expect(original.isConnected).toBe(false);
      }
    } finally {
      vi.useRealTimers();
    }
  });
}

it("keeps a failed navigation read visible until an explicit fresh retry", async () => {
  local.getMeta.mockRejectedValueOnce(new Error("unavailable"));
  const go = mountHelp();
  await go("/app");
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(local.getMeta).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "重试" }));
  expect(await screen.findByRole("region", { name: "继续上次任务" })).toBeTruthy();
  expect(local.getMeta).toHaveBeenCalledTimes(2);
});
