# ADR: F08 扩展 ↔ Web 一次性交接协议（本地协议 v1）

- 状态：M5 实现依据（本地开发候选）
- 范围：`apps/extension` 与 `apps/web` 的 handoff 通道
- 权威边界：本协议是**本地消息协议**，不属于冻结 HTTP/SSE API 契约；其中 `ExtensionHandoff` 与 `CapturePayload` 两个**实体 Schema 来自冻结契约 2.0.0**（`packages/contracts/schemas/v2/`，经 `packages/contract-client` 生成的类型与校验器消费）。消息信封 Schema 为扩展本地 Schema，严格校验但不冒充冻结契约。

## 1. 角色与存储

- **BG**：扩展 background service worker（MV3）。
- **CSW**：运行在已配置 JDLens Web origin 上的扩展 content script（运行时动态注册）。
- **PAGE**：Web 工作台 `/app/jds/handoff` 页面脚本。
- 扩展存储（`chrome.storage.local`）：
  - `jdlens.config`：`{ webOrigin, devLoopbackAcknowledged }`。
  - `jdlens.handoffs`：`Record<handoffId, ExtensionHandoff>`（冻结 Schema，`consumedAt: null` 表示未消费）。
  - `jdlens.tombstones`：`Record<handoffId, { outcome: "consumed" | "cancelled" | "expired", at: string }>`——payload 清除后的短期墓碑，用于对重放给出准确拒绝原因；随 TTL 扫描一并清除。
- Web 侧不持久化任何 handoff 数据；payload 只在确认后进入 IndexedDB JD 库。

## 2. 抓取与首次确认（扩展内）

1. 用户**主动点击**扩展图标 → BG 通过 `chrome.scripting.executeScript` 向当前活动标签页注入提取器（`activeTab` 临时授权）。无后台常驻采集、无轮询、无历史扫描。
2. 提取器按 URL host 选择站点适配器（`boss-v1` / `liepin-v1` / `lagou-v1` / `linkedin-v1`）；无适配器或适配器失败 → 通用兜底：用户选择文本（`selected-text`）→ 正文阅读模式启发式（`reader-mode`）→ 手工补录（`manual` / `unknown`）。
3. Popup 预览：公司、岗位、地点、正文摘要（前 500 字 + 总长度）、来源 URL、适配器状态；公司/岗位/地点可编辑，兜底路径允许手工粘贴正文。`rawText` 为空或超 200,000 字符、title/company 超 300 字符时确认按钮禁用。
4. 用户点击「确认并发送」→ 置 `userConfirmed: true` → 以冻结 `CapturePayload` Schema 严格校验（拒绝未知字段）。取消 → 丢弃，不写入任何存储。

## 3. Handoff 创建（BG）

1. 校验 `webOrigin` 已配置且可信：仅 `https://host[:port]`（无路径/查询/片段），或用户显式确认过开发模式的 `http://localhost|127.0.0.1[:port]`。不可信/格式错误 → 阻断并给修复指引。
2. Popup 在用户手势内确保目标 origin host 权限（`chrome.permissions.request`，源自 `optional_host_permissions`）；拒绝 → 终止并提示。
3. BG 确保 CSW 已按新 origin 动态注册（`chrome.scripting.registerContentScripts`，`persistAcrossSessions: true`）；origin 变更时注销旧注册。
4. 生成 `handoffId`（UUID v4）与 `nonce`（`crypto.getRandomValues` 16 字节 → 32 位小写 hex）；`createdAt`/`expiresAt = now/+10min`；`targetOrigin = webOrigin`；`consumedAt = null`。整体按冻结 `ExtensionHandoff` Schema 校验后入库。
5. `chrome.tabs.create` 打开 `${webOrigin}/app/jds/handoff?handoffId=<id>`。**URL 只携带 handoffId**，绝不携带正文、标题、公司、Key 或 nonce。

## 4. 握手（CSW ↔ PAGE，`window.postMessage`）

所有信封携带 `source: "jdlens-extension"` 与 `version: 1`，按键集合严格校验（等价 `additionalProperties: false`，未知字段即拒绝）。

1. PAGE 挂载后生成 `challenge`（32 位 hex，一次性），广播 `{kind:"handoff-ready", handoffId, challenge}`（targetOrigin = 自身 origin）。
2. CSW 校验：`event.origin === location.origin`、信封合法、`handoffId` 与 URL 一致；加载记录并检查：存在、`targetOrigin === location.origin`、`consumedAt === null`、未过期、未墓碑化。失败 → 回 `{kind:"handoff-unavailable", handoffId, challenge, reason: "not-found"|"consumed"|"cancelled"|"expired"|"origin-mismatch"}`（**不含 payload**）。
3. 通过 → CSW 回 `{kind:"handoff-deliver", handoffId, challenge, nonce, expiresAt, payload}`（challenge 原样回显，绑定本次页面请求；`expiresAt` 随信封携带，供 PAGE 做 TTL 校验）。
4. PAGE 校验 deliver：origin/来源窗口、`challenge` 匹配未决值、`handoffId` 匹配、nonce 格式、`payload` 通过冻结 `CapturePayload` 校验、`expiresAt` 未过。全部通过才展示**第二次确认页**（完整正文可见，公司/岗位可改）。
5. 用户在 PAGE 确认 → 经 BusinessGateway 创建 JD（`sourceType: "extension"`，走既有去重门）→ 成功后发 `{kind:"handoff-accept", handoffId, nonce}`；用户取消 → `{kind:"handoff-cancel", handoffId, nonce}`。
6. CSW 将 accept/cancel 连同 challenge 转发 BG；BG 核对 `nonce === record.nonce`、`handoffId` 匹配、未消费、未过期 → 删除 payload 记录并写墓碑；校验失败一律忽略。
7. 重放：deliver 之后记录已删，后续 ready 一律收到 `unavailable`（墓碑区分 consumed/cancelled/expired）。**单次消费**由此保证。
8. 超时：PAGE 等待 deliver 超过 20s → 显示「未收到扩展交接」与排查指引；BG 侧 TTL 到期由 `chrome.alarms` 扫描清除并写墓碑。
9. Web 未打开/不可达：记录保留至 TTL（popup 展示「待交接」列表，可重开或放弃）；扩展**绝不**自行在 Web 建档。

## 5. 安全不变量

- 最小权限：manifest 仅 `activeTab` / `scripting` / `storage`；目标 Web origin 权限运行时按需请求；禁止 `history`、全量 `tabs`、全局静态 host 权限。
- nonce 只经页面内 postMessage 传递，永不进 URL/日志/遥测；payload 同。
- 扩展内校验器为冻结 Schema 的 **Ajv standalone 预编译产物**（MV3 CSP 禁止 `eval`/`new Function`，不做运行时编译）。
- 成功、取消、过期后 payload 立即清除；墓碑不含正文。
- 不承诺存储加密：安全承诺为最小权限 + 短 TTL + 不可预测 nonce + 可信 origin + 单次消费 + 及时清除。

## 6. 失败语义（fail closed）

适配器失败 → 通用兜底；权限拒绝 → 终止并指引；origin 不可信/不可达 → 阻断；nonce/origin/sender/TTL/重放任一不符 → 拒绝且不产生 JD、不残留草稿、不产生幽灵任务。
