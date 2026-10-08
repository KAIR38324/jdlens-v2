# 全项目架构审查（独立测试候选）

日期：2026-10-08（Asia/Shanghai）。独占工作树 `C:\Users\KAIR\Desktop\JDLENS-V2-qa-architecture`，分支 `codex/full-qa-architecture`，生产基线 `1ad36592503ce3098ad24c8a9c8635f50e527dd5`。本文是测试作者的证据与修复建议，不是集成 PASS；生产修复作者与最终裁决须由主持人独立安排。未使用旧 JDLENS、真实数据、真实 Key 或付费 Provider，未占用 3100/4010 浏览器端口。

## 已稳定复现：API-12 有合法证据时仍接受虚构经历

临时缺陷标识 **ARCH-FACT-01**，建议 A 类事实安全缺陷，最终分级归主持人。依据 PRD §11 事实原则、F11-AC02/05、后端 TRD §6.3。实际生产路径：`buildApp` → `/api/v2/ai/interview/reports:generate` → `AiM4Service.run` → `validateReport`。Fastify inject 运行真实路由、请求/响应校验、领域检查与 SSE writer；只注入合成 Provider，未绕过 M4 校验。

冻结输入：`packages/contracts/fixtures/v2/api-12/success.request.json`。原正常结果：同目录 `success.response.json` 的 `data`。唯一变异是 `data.strengths`：

```json
["你曾在火星科技担任 CTO 十年，带领 500 人团队创造 10 亿元收入。"]
```

原请求只有批处理从 30 分钟降至 12 分钟的回答事实。变异保留所有六维 score、EvidenceRef、quotedAnswerExcerpt、hiringProbabilityIncluded=false 等原值；请求与变异结果在调用前均通过冻结 Schema。正常控制同一命令内 JSON 与 SSE 都通过。阴性预期 JSON `502/PARSE_AI_OUTPUT_INVALID`、SSE `failed` 且不包含虚构内容；实际 JSON **200**、SSE **completed**。两次独立命令重复得到 **3 项：1 通过、2 失败，exit 1**，没有 expected-fail/skip。

```powershell
pnpm --filter @jdlens/api exec tsx --test src/full-qa-architecture-report-facts.contract.test.ts
```

执行环境为基线 HEAD 加本报告和自有新测试，没有生产修改。测试第一个控制同时检查完整响应 Schema、SSE started→progress→partial→completed 与原结果深相等，排除 Provider/路由/夹具不合法。终端末尾 pnpm 对非零退出追加 `Command "tsx" not found`，但此前 Node test 已实际执行并打印 assertion failure；这是 pnpm 包装报错，不是依赖缺失。

现有 `m4.contract.test.ts` 的 `API-12 fails closed when a non-null score has no verifiable interview-turn evidence` 与 `M4 rejects hiring outcomes, answer ghostwriting, and report quotes not found in answers` 覆盖证据缺失/伪造/录用措辞；本变异保持这些检查合法，因此证明另一个盲点。既有 T21b 同时使用无证据分数等非法输出，能够拒绝该组合，不能证明所有合法证据下的叙述也安全。Web `MockSessionRunner.tsx` 将 `report.strengths` 直接渲染为亮点列表（约 663 行），`interview-mock.ts` 的 completed 结果随后可提交会话报告；这条新探针尚未浏览器重放，API 接受与 Web 消費代码为证据，浏览器实际展示/持久化待主持人独立验证。

有限修复建议：校验报告 strengths/risks/各层 actions 中新增公司、职位、时间、数量事实是否来自请求回答/简历事实；允许通用反馈与待补充问题，不能把合法评分引用当作其他字符串的通行证。不要用扩大词表或拒绝所有自由文本代替语义范围设计。修复另树实施并保留本红测、原有效报告与无证据阴性直接回归。

## SSE 客户端纵深探针

临时标识 **ARCH-SSE-01**，建议 B 类非法上游纵深缺口，最终裁决归主持人。新增 `packages/contract-client/src/__tests__/full-qa-architecture-sse.test.ts` 消费冻结 API02 stream fixture；全部变异事件逐个通过 API02StreamEvent Schema。正常控制解析一次 completed。两项最小变异：仅发送合法 completed（没有 started）；保持事件序列只将 completed.requestId 改为另一合法 UUID。客户端两项都 resolve 原结果并调用 completed，没有 `STREAM_PROTOCOL_VIOLATION`。

```powershell
pnpm --filter @jdlens/contract-client exec vitest run src/__tests__/full-qa-architecture-sse.test.ts
```

同一生产基线两次 **3 项：1 通过、2 失败，exit 1**，无 expected-fail。现有真实 API writer 均先发送 started 且沿用路由 requestId；本探针不证明生产 Fastify 会串请求。`consumeEventStream` 当前校验 Schema、sequence、eventId、completed data，却未绑定流内 requestId、未强制首事件 started。另有静态规范差异：前端 TRD §2.4 要求按 eventId 去重，现有 `client.test.ts` 的 `rejects duplicate eventIds as a protocol violation` 明确断言整流拒绝；该策略安全失败但可能降低重放可靠性。本轮不扩写重复事件测试，也不自行修改冻结契约。

## 分层与风险走查

| 边界 | 实际代码与已有断言 | 本轮判断及残余 |
|---|---|---|
| Web→contract-client→API | Web runtime 构造 client；client 请求/响应/SSE 运行时校验；API 从冻结 Schema 装配 ContractValidator；共享 generated 类型存在源哈希漂移门禁 | 分层成立的静态证据；必须 final main contracts:check、check:drift 和真实 API 浏览器 CORS 回归，不能静态记 PASS |
| API→Provider | `provider.ts` 请求级 Key/signal，`net-safety.ts` 地址分类/固定 DNS/手动重定向；M2/M3/M4 一次结构修复再验证 | 无业务数据库/后台业务队列；ARCH-FACT-01 证明事实域检查不完整；真实厂商连通 NOT RUN |
| domain | `packages/domain` 的 dependency tests 及纯规则，实体类型消费 generated 合约 | 不依赖 UI/HTTP/IndexedDB 的架构约束须 final lint/typecheck/test 复跑 |
| Dexie 写入/CAS | `gateways/business.ts` revision CAS、实体+索引事务；`graph-delete.test.ts` 第二 dependent 冲突、中途写错、快照+FK 同事务和完整 undo | 现有单测强；T12 UI 母版→变体→投递依赖全图取消/处理/撤销仍需要浏览器组合 |
| 迁移 | `migrations.ts` 两阶段 durable checkpoint，失败升级事务回滚、旧版本记录 failed；`migration-recovery.test.ts` retry 与 BusinessDatabase.open 自动协议 | checkpoint 不能证明所有未来迁移；已有限定迁移测试待 main 重跑 |
| 备份 | `backup.ts` ZIP→Schema→逐文件 SHA→依赖→check-only；restore 事务内复核 conflict revision、索引与完整性 | `backup-rollback.test.ts` 检验 post-write/quota/index/taskStates/meta/广播回滚；T27 UI 损坏/未知版本/缺依赖/检查零写/替换失败/冲突组合仍未完整浏览器跑 |
| 秘密隔离 | `db/secrets.ts` 与业务库分离；`client.ts` 仅 AI resolve Authorization；备份固定十业务集合，任务/Key 排除；API audit allowlist | T25 三层哨兵和 T26 逐 ZIP entry 解码较强；JS/IndexedDB 秘密区是本地隔离，不是抵抗宿主同源脚本读取的加密声明 |
| SSRF/文件 | net-safety tests 全地址分类、任一 restricted DNS 拒绝；file-parser tests ZIP炸弹/路径/重复、parseable active PDF、无文件系统路径/cancel | 真实公开站点/反爬和 Docker read-only/tmpfs/SIGTERM 另列 NOT RUN；不得放宽安全配置跑绿 |
| 扩展权限 | `wxt.config.ts` activeTab/scripting/storage、optional host permissions；`audit-build.mjs` 审查实际产物，handler tests 校验 origin/nonce/TTL/replay | 固定 http loopback 仅开发；真实 Chrome/Edge 安装授权/拒绝权限/未知站点选择文本 NOT RUN |
| 离线 | SW 排除 API/非GET；`m5-offline.spec.ts` 预热后离线 reload/状态/恢复网络 | T29 编辑/搜索/四视图/PDF/AI URL文件拒绝/不重发全组合仍待浏览器补测 |

## 执行范围与停止点

独立测试作者只添加自有测试与两份报告，不改生产、已有测试、contracts、集成状态、根清单和锁文件。不 merge/push/deploy。本文候选应先由主持人独立复现 ARCH-FACT-01 并分派另一生产作者；ARCH-SSE-01 单独提交与独立裁决。最终主线无缓存全仓门禁和完整浏览器结果由主持人填验收报告，本候选不代填总体通过。
