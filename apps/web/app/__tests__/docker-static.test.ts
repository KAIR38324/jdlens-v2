// @vitest-environment node
/**
 * M5-FE-A05 静态验证：Web Docker 产物可复现构建的结构性断言。
 * 本宿主没有 Docker CLI，运行时容器冒烟仍列为 RELEASE-READY 门槛；
 * 这里静态锁定：web 有 build producer、生产命令/端口/非 root/只读兼容、
 * 不注入 E2E mock 开关、健康检查与 nginx 反代约定一致。
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(__dirname, "../../../..");
const dockerfile = readFileSync(path.join(REPO_ROOT, "apps/web/Dockerfile"), "utf8");
const compose = readFileSync(path.join(REPO_ROOT, "docker-compose.yml"), "utf8");
const nextConfig = readFileSync(path.join(REPO_ROOT, "apps/web/next.config.ts"), "utf8");
const nginxConf = readFileSync(path.join(REPO_ROOT, "deploy/nginx/jdlens.conf"), "utf8");

/** 提取 compose 中 web 服务的配置块（web: 到下一个顶层服务键之间）。 */
function composeServiceBlock(name: string): string {
  const match = compose.match(new RegExp(`^  ${name}:\\n([\\s\\S]*?)(?=^  \\w+:|^networks:)` , "m"));
  expect(match, `compose 缺少 ${name} 服务`).toBeTruthy();
  return match![1]!;
}

describe("Web Dockerfile（M5-FE-A05）", () => {
  it("多阶段构建：build 阶段冻结锁安装 + 生产 build，runtime 阶段携带 standalone 产物", () => {
    expect(dockerfile).toMatch(/FROM .+ AS build/);
    expect(dockerfile).toMatch(/FROM .+ AS runtime/);
    expect(dockerfile).toContain("pnpm install --frozen-lockfile --filter @jdlens/web");
    expect(dockerfile).toContain("pnpm --filter @jdlens/web run build");
    expect(dockerfile).toContain(".next/standalone");
  });

  it("生产命令与端口正确：node apps/web/server.js，EXPOSE 3000，监听 0.0.0.0", () => {
    expect(dockerfile).toContain('CMD ["node", "apps/web/server.js"]');
    expect(dockerfile).toContain("EXPOSE 3000");
    expect(dockerfile).toMatch(/PORT=3000/);
    expect(dockerfile).toMatch(/HOSTNAME=0\.0\.0\.0/);
  });

  it("非 root 运行（uid/gid 10001），与 Compose 只读根文件系统兼容（无运行时写需求）", () => {
    expect(dockerfile).toContain("USER 10001:10001");
    expect(dockerfile).toContain("--uid 10001");
  });

  it("不注入 E2E/mock 开关（生产构建纯净）", () => {
    expect(dockerfile).not.toContain("MOCK_SCENARIO");
    expect(dockerfile).not.toContain("build:e2e");
  });

  it("next.config 启用 standalone 且 tracing root 提升到仓库根（monorepo）", () => {
    expect(nextConfig).toContain('output: "standalone"');
    expect(nextConfig).toContain("outputFileTracingRoot");
  });
});

describe("docker-compose.yml web 服务（M5-FE-A05）", () => {
  it("web 有 build producer：context 仓根 + apps/web/Dockerfile", () => {
    const web = composeServiceBlock("web");
    expect(web).toContain("build:");
    expect(web).toContain("context: .");
    expect(web).toContain("dockerfile: apps/web/Dockerfile");
  });

  it("web 保持只读根文件系统 + tmpfs + no-new-privileges，且有健康检查", () => {
    const web = composeServiceBlock("web");
    expect(web).toContain("read_only: true");
    expect(web).toContain("tmpfs:");
    expect(web).toContain("no-new-privileges:true");
    expect(web).toContain("healthcheck:");
    expect(web).toContain("127.0.0.1:3000");
  });

  it("proxy 等待 web 健康；nginx 反代约定 web:3000 与 Dockerfile EXPOSE 一致", () => {
    const proxy = composeServiceBlock("proxy");
    expect(proxy).toMatch(/web:\s*\n\s*condition: service_healthy/);
    expect(nginxConf).toContain("proxy_pass http://web:3000");
  });

  it("api/proxy 服务不被本轮改动破坏（既有约定保持）", () => {
    const api = composeServiceBlock("api");
    expect(api).toContain("dockerfile: apps/api/Dockerfile");
    expect(api).toContain("/health/ready");
    expect(nginxConf).toContain("server api:3001");
  });
});
