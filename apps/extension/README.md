# @jdlens/extension — JDLens 职位抓取扩展（F08）

JDLens V2 的浏览器扩展（Manifest V3，Chrome / Edge）。用户在招聘网站职位页**主动点击**扩展图标，提取职位内容并在 popup 预览确认，随后扩展在已配置的 JDLens Web 工作台打开交接页，由工作台**第二次确认**后才写入本地 JD 库。

协议与安全模型的权威描述：`docs/prd-v2/M5-F08-Handoff-Protocol-ADR.md`（本地协议 v1，非冻结 HTTP 契约；`CapturePayload` / `ExtensionHandoff` 两个实体 Schema 来自冻结契约 2.0.0）。

## 安全不变量（ADR §5）

- 最小权限：manifest 恰为 `activeTab` / `scripting` / `storage` / `alarms`；`alarms` 仅用于短时交接正文到期清理与启动重建，不读取页面或浏览历史；无 `history`、无全量 `tabs`、无静态 host 权限、无静态 content_scripts。
- 目标 Web origin 权限在**用户手势内**按需请求（`optional_host_permissions` 白名单：`https://*/*`、开发模式 `http://localhost|127.0.0.1`）。
- 交接 URL 只携带随机 `handoffId`；正文与 `nonce` 永不进 URL / 日志。
- 校验器为冻结 Schema 的 Ajv standalone **预编译产物**（MV3 CSP 禁止运行时编译）；生成脚本 `scripts/build-validators.mjs`。
- 单次消费：accept/cancel/过期后 payload 立即清除并写短期墓碑，重放收到准确拒绝原因。
- 不存储任何 AI Key；不承诺存储加密。

`pnpm run build` 末尾的 `scripts/audit-build.mjs` 会对两个浏览器的产物机器复核上述权限 / CSP / 产物断言，任一失败即构建失败。

## 结构

```
entrypoints/
  background.ts            # BG service worker：消息路由、handoff 生命周期、CSW 动态注册、TTL 扫描
  extractor.ts             # 无注册提取器：用户手势内 executeScript 注入活动标签页
  popup/                   # 预览 / 确认 / 待交接列表（vanilla TS，中文）
  options/                 # webOrigin 配置页（可达性检查 + 权限请求）
  web-handoff.content.ts   # CSW：运行时按 origin 动态注册，实现 ADR §4 页面握手
src/
  adapters/                # boss-v1 / liepin-v1 / lagou-v1 / linkedin-v1 + 通用兜底（selected-text → reader-mode）
  lib/                     # capture / web-origin / handoff-store / handoff-service / csw-handler（可测试核心）
  protocol/                # envelopes.json（本地信封 Schema）+ 扩展内部消息类型
  generated/               # Ajv standalone 预编译校验器（build/test 时自动重新生成）
scripts/
  build-validators.mjs     # 冻结 Schema + 信封 Schema → src/generated/validators.ts
  audit-build.mjs          # 构建产物安全审计（fail closed）
test/                      # vitest；DOM fixture 全为合成 HTML，禁用真实用户页面
```

## 命令

```bash
pnpm run build       # 生成校验器 → chrome+edge 双构建 → 产物审计
pnpm run test        # 生成校验器 → vitest
pnpm run typecheck   # wxt prepare + tsc
pnpm run lint        # eslint
```

## 与 Web 工作台的配合

1. 设置页填写 `webOrigin`（仅 https，或确认后的开发模式 loopback），保存时做可达性检查并请求站点权限。
2. BG 按该 origin 动态注册 CSW（`chrome.scripting.registerContentScripts`，`persistAcrossSessions: true`）。
3. 交接页：`${webOrigin}/app/jds/handoff?handoffId=<id>`，PAGE ↔ CSW 经 `window.postMessage` 完成 challenge 绑定的一次性交接（详见 ADR §4）。
