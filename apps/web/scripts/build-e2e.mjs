/**
 * E2E 专用构建（M5-C6）：Playwright 跑在 production build（next start）上，
 * 而 NEXT_PUBLIC_* 只在构建期内联，因此 E2E 构建必须显式打开两个开关：
 *
 * - NEXT_PUBLIC_JDLENS_API_BASE=http://127.0.0.1:4010：把请求指向 Playwright
 *   启动的 mock-server（生产默认是同源反代空串，绝不能默认 4010）；
 * - NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED=1：允许注入 X-Mock-Scenario
 *   （真实 API 路径与正式发布构建中该 header 不存在）。
 *
 * 交付/发布构建请使用 `pnpm run build`（不含上述开关）。
 */
import { spawnSync } from "node:child_process";

process.env.NEXT_PUBLIC_JDLENS_API_BASE ??= "http://127.0.0.1:4010";
process.env.NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED = "1";

const result = spawnSync("pnpm", ["exec", "next", "build", "--webpack"], {
  stdio: "inherit",
  shell: true,
  env: process.env,
});
process.exit(result.status ?? 1);
