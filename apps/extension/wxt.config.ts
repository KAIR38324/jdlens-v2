import { defineConfig } from "wxt";

// 最小权限（ADR §5）：activeTab/scripting/storage + 交接 TTL 清理必需 alarms；目标 Web origin 与
// 开发模式 loopback 权限运行时按需请求（optional_host_permissions），
// 无静态 content_scripts（CSW 由 BG 动态注册）。scripts/audit-build.mjs
// 会对构建产物复核这些不变量。
export default defineConfig({
  srcDir: ".",
  manifest: {
    name: "JDLens",
    description: "JDLens V2 职位抓取助手：主动点击抓取招聘页，经二次确认后交接给 JDLens 工作台。",
    permissions: ["activeTab", "scripting", "storage", "alarms"],
    optional_host_permissions: ["https://*/*", "http://localhost/*", "http://127.0.0.1/*"],
    action: {
      default_title: "抓取当前职位页到 JDLens",
    },
  },
});
