import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * 冒烟测试（静态分析方案）。
 *
 * 渲染级行为测试见同目录的 wizard.test.tsx 等组件测试；此文件只保留对
 * SSR Landing 与工作台壳的源码级断言（JS 禁用场景必须可用的部分）。
 */

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = join(here, "..", "..");

function readSource(rel: string): string {
  return readFileSync(join(webRoot, rel), "utf8");
}

const landing = readSource("app/page.tsx");
const appLayout = readSource("app/app/layout.tsx");
const workspace = readSource("app/app/_components/WorkspaceFrame.tsx");
const workspaceStyles = readSource("app/app/workspace-ui.css");
const rootLayout = readSource("app/layout.tsx");

describe("Landing（PRD F01）", () => {
  it("首屏包含三个信任信息：本地优先 / BYO Key / 开源", () => {
    expect(landing).toContain("本地优先");
    expect(landing).toContain("BYO Key");
    expect(landing).toContain("开源");
  });

  it("包含 CTA：立即开始（→/app）与 查看开源部署", () => {
    expect(landing).toContain("立即开始");
    expect(landing).toContain('href="/app"');
    expect(landing).toContain("查看开源部署");
  });

  it("信任带说明为事实性陈述（指明 IndexedDB / 本机密钥库 / MIT）", () => {
    expect(landing).toContain("IndexedDB");
    expect(landing).toContain("本机密钥库");
    expect(landing).toContain("MIT");
  });

  it("不含虚构用户数、公司 Logo 墙或效果数字等营销话术", () => {
    const banned = [
      /[\d,]+\s*\+?\s*(位|名)?用户/,
      /用户信赖|用户的共同选择/,
      /家公司|企业都在用/,
      /提升\s*\d+\s*%/,
      /offer\s*率/,
      / Logo 墙|logo 墙/,
    ];
    for (const pattern of banned) {
      expect(landing).not.toMatch(pattern);
    }
  });

  it("四步闭环：母版 → JD → 投递 → 面试", () => {
    for (const step of ["母版", "JD", "投递", "面试"]) {
      expect(landing).toContain(step);
    }
  });

  it("页脚包含 隐私 / 文档 链接与版本号 2.0.0", () => {
    expect(landing).toContain('href="/privacy"');
    expect(landing).toContain('href="/docs"');
    expect(landing).toContain("2.0.0");
  });

  it("为静态 SSR 页面（不含客户端指令）", () => {
    expect(landing).not.toContain('"use client"');
    expect(landing).not.toContain("'use client'");
  });
});

describe("根 layout（a11y）", () => {
  it('html lang="zh-CN"', () => {
    expect(rootLayout).toContain('lang="zh-CN"');
  });

  it("包含跳转主内容链接", () => {
    expect(rootLayout).toContain('href="#main"');
    expect(rootLayout).toContain("跳到主内容");
  });
});

describe("工作台壳", () => {
  it("一级导航固定六项：总览 / 简历 / JD / 匹配 / 投递 / 面试", () => {
    expect(appLayout).toContain("<WorkspaceFrame");
    for (const label of ["总览", "简历", "JD", "匹配", "投递", "面试"]) {
      expect(workspace).toContain(`label: "${label}"`);
    }
  });

  it("底部三项：AI 状态与设置 / 本地数据与备份 / 帮助·隐私·版本", () => {
    expect(workspace).toContain("AI 状态与设置");
    expect(workspace).toContain("本地数据与备份");
    expect(workspace).toContain("帮助 / 隐私 / 版本");
  });

  it("移动端响应式：底部栏收束规则存在", () => {
    expect(workspace).toContain("bottom-0");
    expect(workspace).toContain("md:sticky");
    expect(workspaceStyles).toMatch(/min-width: 768px\)\s*\{\s*\.jd-workspace \.jd-app-sidebar\s*\{\s*width:.*--desk-nav-width/);
  });
});

describe("工作台占位页", () => {
  it("面试页已在 M4 实现为真实功能页（F11 题库/自我介绍/模拟面试）", () => {
    expect(readSource("app/app/interview/page.tsx")).toContain("InterviewClient");
  });

  it("投递页已在 M4 实现为真实功能页（F10 四视图）", () => {
    expect(readSource("app/app/applications/page.tsx")).toContain("ApplicationsClient");
  });

  it("匹配页已在 M3 实现为真实功能页（F09 工作区）", () => {
    expect(readSource("app/app/match/page.tsx")).toContain("MatchHomeClient");
  });

  it("总览与本地数据页已在 M1 实现为真实功能页", () => {
    expect(readSource("app/app/page.tsx")).toContain("OverviewPanel");
    expect(readSource("app/app/data/page.tsx")).toContain("BackupPanel");
  });

  it("JD 库与设置页已在 M2 实现为真实功能页", () => {
    expect(readSource("app/app/jds/page.tsx")).toContain("JdsClient");
    expect(readSource("app/app/settings/page.tsx")).toContain("SettingsClient");
  });

  it("空态组件默认带「后续里程碑交付」阶段标注", () => {
    expect(readSource("app/app/_components/EmptyState.tsx")).toContain(
      "后续里程碑交付",
    );
  });
});
