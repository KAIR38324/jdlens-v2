/* eslint-disable @typescript-eslint/no-explicit-any -- 冻结 fixture 的镜像构造，与 apps/api 契约测试（safeApi06）同一写法 */
/**
 * M5-C4 跨栈 smoke：真实 apps/api（in-process buildApp，监听真实回环端口）
 * + Web 侧生成的 contract-client + node:http 假 OpenAI 上游。
 *
 * 本脚本验证的是「真实 JDLens API + 确定性本地测试上游」，不是外部真实
 * Provider（外部 Provider smoke 需要用户主动提供一次性 Key，未提供时登记
 * RELEASE-READY pending）。
 *
 * 覆盖（C.4 最小矩阵）：
 *  1. health live/ready（无 Key 非 AI 路径）；
 *  2. API-03 文件解析、API-05 URL 抓取（无 Key 非 AI 路径）；
 *  3. API-01 JSON AI 路径（connections:test，BYO Key 经 API 转发到上游）；
 *  4. API-06 SSE AI 路径（jds:analyze，真实流式事件序列）；
 *  5. SSE 客户端取消（abort 后 Promise 拒绝，无伪造成功）；
 *  6. 结构化失败：无 Authorization → 401 AI_KEY_MISSING；
 *  7. 限流：rateLimitMax=1 时第二请求 429 RATE_LIMITED；
 *  8. CORS：白名单外 origin 预检 403、白名单内 204；
 *  9. 真实 API 全程未收到 X-Mock-Scenario（生产门：NODE_ENV=production 且
 *     localStorage 被故意投毒时 extraHeaders 仍为空）。
 *
 * 运行：pnpm --filter @jdlens/web run smoke:real-api
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { resolve } from "node:path";
import { buildApp } from "../../api/src/app.ts";
import { OpenAiCompatibleProvider } from "../../api/src/provider.ts";
import { defaultRuntimeConfig, type RuntimeConfig } from "../../api/src/runtime.ts";
import { SafeWebFetcher } from "../../api/src/web-fetcher.ts";
import { ContractError, createContractClient } from "@jdlens/contract-client";

// 生产门断言必须在加载 runtime.ts 之前锁死构建模式。
process.env.NODE_ENV = "production";
delete process.env.NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED;

const FIXTURES = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2");
const fixture = <T>(api: string, name: string): T =>
  JSON.parse(readFileSync(resolve(FIXTURES, api, name), "utf8")) as T;

// ---------------------------------------------------------------------------
// API-06 语料：与 apps/api m2.contract.test.ts safeApi06() 同一构造 ——
// provider 产出必须带与 input.jd.rawText 对齐的 evidenceRange（事实安全边界）。
// ---------------------------------------------------------------------------
function safeApi06(): { request: any; result: any; expectedTitle: string } {
  const request = fixture<any>("api-06", "success.request.json");
  const result = fixture<{ data: Record<string, any> }>("api-06", "success.response.json").data;
  const fields = [
    result.title,
    result.company,
    result.experienceYears,
    ...[
      "responsibilities",
      "requirements",
      "preferredQualifications",
      "hardSkills",
      "softSkills",
      "education",
      "languageRequirements",
      "keywords",
    ].flatMap((name) => result[name]),
  ];
  const evidence = fields.map((field) =>
    typeof field.value === "object" ? field.value.rawText : String(field.value),
  );
  request.input.jd.rawText = evidence.join(" | ");
  for (const field of fields) {
    const text = typeof field.value === "object" ? field.value.rawText : String(field.value);
    const start = Array.from(request.input.jd.rawText.slice(0, request.input.jd.rawText.indexOf(text))).length;
    field.source = "extracted";
    field.evidenceText = text;
    field.evidenceRange = { start, end: start + Array.from(text).length, unit: "unicodeCodePoint" };
    field.unavailable = false;
  }
  return { request, result, expectedTitle: String(result.title.value) };
}

// ---------------------------------------------------------------------------
// 假 OpenAI 上游 + 假 JD 页面（同一 HTTP 服务，两个路径族）。
// 鉴权头到达上游即证明 BYO Key 经 API 转发；服务永不落盘任何内容。
// ---------------------------------------------------------------------------
interface UpstreamState {
  authorizations: string[];
  chatCalls: number;
}

async function startUpstream(api06Result: unknown): Promise<{ server: Server; baseUrl: string; state: UpstreamState }> {
  const state: UpstreamState = { authorizations: [], chatCalls: 0 };
  const server = createServer((req, res) => {
    if (req.method === "POST" && req.url === "/v1/chat/completions") {
      state.chatCalls += 1;
      state.authorizations.push(String(req.headers.authorization ?? ""));
      let raw = "";
      req.on("data", (chunk) => (raw += chunk));
      req.on("end", () => {
        const body = JSON.parse(raw) as { stream?: boolean; messages?: unknown };
        const isProbe = JSON.stringify(body.messages ?? []).includes("Synthetic");
        const content = isProbe ? '{"ok":true}' : JSON.stringify(api06Result);
        if (body.stream === true) {
          res.writeHead(200, { "content-type": "text/event-stream" });
          const mid = Math.ceil(content.length / 2);
          const frame = (text: string) =>
            `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`;
          res.write(frame(content.slice(0, mid)));
          res.write(frame(content.slice(mid)));
          res.end("data: [DONE]\n\n");
          return;
        }
        res.writeHead(200, { "content-type": "application/json" });
        res.end(
          JSON.stringify({
            choices: [{ message: { content } }],
            usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 },
          }),
        );
      });
      return;
    }
    if (req.method === "GET" && req.url === "/jd/position-1") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(
        `<!doctype html><html><head><title>高级后端工程师 - 合成科技</title></head>` +
          `<body><main><h1>高级后端工程师</h1><p>负责分布式系统开发，要求五年以上经验，熟悉 TypeScript 与 Node.js。</p></main></body></html>`,
      );
      return;
    }
    res.writeHead(404).end("not found");
  });
  await new Promise<void>((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
  const { port } = server.address() as AddressInfo;
  return { server, baseUrl: `http://127.0.0.1:${port}`, state };
}

// ---------------------------------------------------------------------------

const runtime = (overrides: Partial<RuntimeConfig> = {}): RuntimeConfig => ({
  ...defaultRuntimeConfig,
  ...overrides,
});

async function main(): Promise<void> {
  const checks: string[] = [];
  const { request: api06Request, result: api06Result, expectedTitle } = safeApi06();
  const upstream = await startUpstream(api06Result);
  const providerBlock = {
    providerId: "custom",
    model: "smoke-model",
    baseUrl: `${upstream.baseUrl}/v1`,
    parameters: {},
  };

  // —— 生产门：投毒 localStorage 也绝不发出 X-Mock-Scenario ——
  const runtimeModule = await import("../app/app/_lib/runtime.ts");
  assert.equal(
    runtimeModule.isMockScenarioInjectionEnabled(),
    false,
    "production 构建默认禁止注入 X-Mock-Scenario",
  );
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: () => "poisoned-scenario",
    setItem: () => undefined,
    removeItem: () => undefined,
  };
  assert.deepEqual(runtimeModule.mockScenarioHeaders(), {}, "投毒 localStorage 下 extraHeaders 仍为空");

  let sawMockScenarioHeader = false;
  const runtimeConfig = runtime({ corsOrigins: ["http://127.0.0.1:3100"] });
  const app = buildApp({
    provider: new OpenAiCompatibleProvider({ allowDevelopmentLoopbackHttp: true }),
    webFetcher: new SafeWebFetcher({ allowDevelopmentLoopbackHttp: true }),
    runtime: runtimeConfig,
  });
  app.addHook("onRequest", (req, _reply, done) => {
    if (req.headers["x-mock-scenario"] !== undefined) sawMockScenarioHeader = true;
    done();
  });
  const origin = await app.listen({ port: 0, host: "127.0.0.1" });

  const client = createContractClient({
    baseUrl: origin,
    getAuthToken: async () => "sk-smoke-real-api",
    extraHeaders: runtimeModule.mockScenarioHeaders,
  });

  try {
    // 1. health（无 Key 非 AI 路径）
    assert.equal((await client.healthLive()).status, "ok");
    assert.equal((await client.healthReady()).status, "ok");
    checks.push("health live/ready");

    // 2a. API-03 文件解析（multipart，无 Key）
    const api03 = fixture<{ fileName: string; mediaType: string; contentBase64: string }>(
      "api-03",
      "success.request.json",
    );
    const parsed = await client.parseResumeFile({
      file: new Blob([Buffer.from(api03.contentBase64, "base64")], { type: api03.mediaType }),
      fileName: api03.fileName,
    });
    assert.equal(typeof (parsed as { data?: unknown }).data, "object");
    checks.push("API-03 files/resumes:parse");

    // 2b. API-05 URL 抓取（无 Key，经 SafeWebFetcher 到本地测试页）
    const fetched = await client.fetchJd({ url: `${upstream.baseUrl}/jd/position-1` });
    assert.match(JSON.stringify(fetched), /分布式系统开发/u);
    checks.push("API-05 web/jds:fetch");

    // 3. API-01 JSON AI 路径（BYO Key 转发到上游）
    const api01Request = fixture<any>("api-01", "success.request.json");
    api01Request.provider = providerBlock;
    const connection = await client.testConnection(api01Request);
    assert.ok((connection as { data?: { capabilities?: unknown[] } }).data);
    checks.push("API-01 ai/connections:test");

    // 4. API-06 SSE AI 路径
    api06Request.provider = providerBlock;
    const eventTypes: string[] = [];
    const analysis = await client.analyzeJd(api06Request, {
      callbacks: {
        onStarted: () => eventTypes.push("started"),
        onPartial: () => eventTypes.push("partial"),
      },
    });
    assert.ok(eventTypes.includes("started"), "SSE started 事件");
    assert.match(JSON.stringify(analysis), new RegExp(expectedTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "u"));
    checks.push("API-06 ai/jds:analyze (SSE)");

    // 5. SSE 客户端取消：abort 后 Promise 拒绝，绝不伪造成功
    const controller = new AbortController();
    const cancelled = client.analyzeJd(
      { ...api06Request },
      { signal: controller.signal, callbacks: { onStarted: () => controller.abort() } },
    );
    await assert.rejects(cancelled);
    checks.push("SSE cancel (abort → reject)");

    // 6. 结构化失败：无 Authorization → 401 AI_KEY_MISSING
    const anonClient = createContractClient({
      baseUrl: origin,
      getAuthToken: async () => undefined,
      extraHeaders: runtimeModule.mockScenarioHeaders,
    });
    const missingKey = await anonClient.testConnection(api01Request).then(
      () => null,
      (error: unknown) => error,
    );
    assert.ok(missingKey instanceof ContractError, "401 必须映射为 ContractError");
    assert.equal(missingKey.code, "AI_KEY_MISSING");
    checks.push("401 AI_KEY_MISSING");

    // 7. 限流：rateLimitMax=1 的独立实例，第二请求 429 RATE_LIMITED
    const limitedApp = buildApp({
      provider: new OpenAiCompatibleProvider({ allowDevelopmentLoopbackHttp: true }),
      runtime: runtime({ rateLimitMax: 1 }),
    });
    const limitedOrigin = await limitedApp.listen({ port: 0, host: "127.0.0.1" });
    try {
      const limitedClient = createContractClient({
        baseUrl: limitedOrigin,
        getAuthToken: async () => "sk-smoke-real-api",
        extraHeaders: runtimeModule.mockScenarioHeaders,
      });
      await limitedClient.testConnection(api01Request);
      const limited = await limitedClient.testConnection(api01Request).then(
        () => null,
        (error: unknown) => error,
      );
      assert.ok(limited instanceof ContractError);
      assert.equal(limited.code, "RATE_LIMITED");
      checks.push("429 RATE_LIMITED (rateLimitMax=1)");
    } finally {
      await limitedApp.close();
    }

    // 8. CORS：白名单外 403 / 白名单内 204
    const preflight = (originHeader: string) =>
      fetch(`${origin}/api/v2/ai/resume-fields:assist`, {
        method: "OPTIONS",
        headers: { origin: originHeader, "access-control-request-method": "POST" },
      });
    assert.equal((await preflight("https://attacker.example")).status, 403);
    assert.equal((await preflight("http://127.0.0.1:3100")).status, 204);
    checks.push("CORS allowlist (403/204)");

    // 9. BYO Key 到达上游；真实 API 全程未见 X-Mock-Scenario
    assert.ok(upstream.state.chatCalls >= 3, "上游确实被调用");
    assert.ok(
      upstream.state.authorizations.every((value) => value === "Bearer sk-smoke-real-api"),
      "BYO Key 经 API 原样转发到上游",
    );
    assert.equal(sawMockScenarioHeader, false, "真实 API 收到了 X-Mock-Scenario —— 生产门失效");
    checks.push("no X-Mock-Scenario at real API");
  } finally {
    await app.close();
    upstream.server.close();
  }

  console.log(
    "M5-REAL-API-SMOKE",
    JSON.stringify({
      verdict: "PASS",
      scope: "真实 JDLens API (apps/api buildApp) + 本地确定性测试上游（非外部真实 Provider）",
      upstreamChatCalls: upstream.state.chatCalls,
      checks,
    }),
  );
}

await main();
