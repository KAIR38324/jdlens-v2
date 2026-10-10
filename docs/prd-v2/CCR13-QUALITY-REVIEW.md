# CCR-13 Task1 独立代码质量审查

日期：2026-10-10。审查者：`/root/ccr13_quality_review`。这是规格有限复核之后的一次 fresh 质量审查，不是契约作者或集成裁决者。

**有限结论：CHANGES_REQUIRED。发现一个可执行 A 类契约批准门禁缺口 A-01：精确 candidate SHA 未绑定能力/版本注册表，错误 API-13 响应身份可被正式批准且通过 frozen generator/lint。建议原作者只修复注册表精确语义绑定，再定向复核该项。** B-01 是失败回滚的维护观察，不作为阻塞。没有把 Tasks2–9 尚未实施的业务能力判成 Task1 缺陷；只有 root 能接受精确候选、执行真实冻结、记录 PASS 或合并。

## 1. 精确身份与边界

- 唯一树：`C:/Users/KAIR/.codex/worktrees/ccr13-quality-review/JDLENS-V2`；分支：`codex/review-ccr13-quality`。
- 初始精确 clean HEAD：`5dbd96b7d6ce37b19616280396f311f3c4a0c143`。
- 受审作者 clean/stopped HEAD：`ea286f955669e0cee3cfa494683371b8cc155b56`；完整作者变更基线：`a5a26ee8234f8ed5054c496e8a97dd8016588276`。本树 `packages/contracts` 对作者 HEAD 的 Git diff 为零。
- 实际 candidate SHA-256：`8c8f12e05ac30824185fa806c39b3b221bf215a1788f4e24f0fafb6aa2c81d09`。
- 阅读 AGENTS、获批 CCR/组装 PRD、Task1 派工、完整 delivery 与规格报告（含完整第7节）；M0 冻结报告、主持手册/运营快照及原 PRD/两 TRD 的相关契约、职责和 CCR-13 章节只作只读依据。未读取旧 JDLENS 实现。
- 审查完整作者变更范围与手写源/测试差异、必要原源上下文；生成工件以正式生成源、实际严格编译、原件字节 diff、完整工件 hash 和官方 baseline 比较核证。重点完整源审：`contract-source-2.1.mjs`、`assembly-fixtures.mjs`、`assembly-invariants.mjs`、独立 Ajv、generator、lint/validate/compatibility、release lifecycle/CLI 与两个测试文件。
- 唯一自主 tracked 写入为本文；独立 harness/日志/复制树均在 ignored `temp/ccr13-quality-review/`。没有修改生产/契约/测试、其他包、锁、main、状态或 handbook；未合并、push、启动服务/浏览器或实际冻结真实契约。

## 2. A-01：获审 SHA 没有绑定关键版本注册表

**分级：A，核心契约批准门禁。** 当前 author registry 本身是正确的；缺陷是批准流程能够在相同获审 candidate SHA 下接受未获审的 registry 语义，并将它永久写入 frozen 审批。不是后续消费者缺失或自然语言事实防线观察。

精确位置：

- `packages/contracts/scripts/generate-current.mjs:65`：candidate baseline 含 OpenAPI/Schema/catalog/fixture manifest，但没有生成的 `manifest.json` 注册表。
- `packages/contracts/scripts/release-lifecycle.mjs:76`：approval 前读取 registry；`:77`、`:78` 仅核 current、legacy 和本版本 status，没有比较 operation/目录/集合语义。
- `packages/contracts/scripts/release-lifecycle.mjs:128`、`:129`：保留该 registry 的其余字段，仅添加 frozen 状态与审批身份；`:133` 将其实际 hash 纳入 receipt 的 approvedFiles。
- `packages/contracts/scripts/lint-current.mjs:40`：只核逐项 `supportedResponseVersions`，不核 `responseVersion` 与实际端点 const 的一致性。

独立输入只有一处变化：在隔离 candidate repo 将

```text
manifest.operationVersions["API-13"].responseVersion
2.1.0 → 2.0.0
```

`supportedResponseVersions=["2.1.0"]`、全部 Schema/API 工件、23 项 source fingerprints 及 candidate bytes 均保持。然后执行复制出的同一生产 CLI：

```text
node <isolated-root>/scripts/freeze-baseline.mjs --approve --version 2.1.0 --expected-candidate-sha256 8c8f12e05ac30824185fa806c39b3b221bf215a1788f4e24f0fafb6aa2c81d09
node <isolated-root>/scripts/generate-contracts.mjs
node <isolated-root>/scripts/lint-current.mjs
```

实际结果：三条命令分别 **exit0 / exit0 / exit0**。generator 输出 `verified frozen 2.1.0`；lint 输出 current passed。frozen registry 仍明示 API-13 `responseVersion=2.0.0`，但实际 OpenAPI header 与白名单仍为 2.1.0。receipt 的 `approvedFiles["manifest.json"]` 和错误 registry 实际 SHA 都是 `e6e49a54f87b46e5e20e5ef7cb0878f3b72f373829645ab539edb12da750066d`。generator/lint 前后整棵隔离 repo 文件 hash 零变化，证明它们验证并接受该矛盾身份，而非生成时把它修正。

影响：PRD/TRD 指定 manifest 是版本/能力分发来源；批准候选的 SHA 目前只约束其他工件，不能证明所批准的 registry 就是独立获审 registry。一个改变响应身份的 registry 可以被 receipt 合法化，之后其自身 hash 验证仍通过。没有宣称已发生真实 API/client 错误；Task1 的精确批准保证本身已被实际绕过。

建议有限修复：把发布前 registry 的完整规范语义纳入获审 candidate 的不可变绑定，或从单一正式生成源构造规范 registry 并在 approve/frozen 验证中精确比较。比较覆盖 current/legacy、两版本目录和 artifact/catalog/source 路径、集合闭集、完整 operation 集及 request/result/responseVersion/严格白名单；只容许明确的 frozen 发布状态/审批元数据增量。lint 同时核实际响应身份和注册表一致性。补一个真实隔离 CLI 阴性，证明同一获审 SHA 下上述单字段漂移拒绝且零写。新 candidate SHA 由 root 复核接受，不继续沿用旧 SHA 宣称精确批准。

## 3. B-01：新审批文件部分写失败会留下 orphan receipt

**分级：B，辅助冻结流程的错误恢复/维护项，不升级成 A。** 原 candidate 和原 2.0 工件没有损坏；后续 generator fail closed，没有把半审批当成可用冻结发布。

位置：`packages/contracts/scripts/release-lifecycle.mjs:140`、`:141`、`:142`、`:146`。已有文件在调用 write 前加入 written；新正式 baseline/receipt 只在 write 成功返回后加入 written。真实 writeFileSync 可能先创建部分文件再报 ENOSPC，此时该新文件不在回滚列表。

有限故障注入通过 Node fs preload 执行同一未修改生产 CLI：仅在新 `releases/2.1.0/approval.json` 的写入保留前32字节后抛 `ENOSPC`，后续 fs 调用恢复正常。实际 approve **exit1**；完整隔离 repo 前后只有新 receipt 一项变化，formal baseline 已移除，所有已有文件字节相同。随后默认 generator **exit1**，拒绝 candidate/frozen 状态不一致。相对的已有 OpenAPI 文件 partial-write 控制也 approve exit1，但回滚后整 repo hash 完全相同、formal/receipt 均不存在，随后 generator exit0。

建议维护性修复：明确跟踪本次排他创建的新文件，在 partial-write 异常时清除本次创建的 partial 文件；须保留 `wx` 防覆盖，不得删除竞争者创建的审批。当前观察只要求人工恢复失败创建的辅助文件，不影响 A-01 的独立分级与有限修复范围。

## 4. 已核质量与实跑结果

| 检查 | 本树实际结果 |
|---|---|
| 一次 `pnpm --filter @jdlens/contracts run check` | 完整串行链完成：原 12 API/107 Schema/118 fixtures，current 127/19，262 原合法 payload/events；23 tests passed、0 fail/skip/cancel；显式官方 2.0 baseline 与补充精确结构比较均通过。日志 `temp/ccr13-quality-review/contracts-check.log`。结束工作区 clean。 |
| 原件与禁区 Git diff | 作者基线→作者 HEAD 的旧源/lint/validate/breaking、原 Schema/fixtures/OpenAPI/catalogs/review/正式和历史 baseline/M0 冻结报告零 diff；apps、其他 packages、锁/根配置零 diff。本树 contracts→精确作者 HEAD 零 diff。 |
| 原字节、版本与生成闭集 | 当前 lint 实际核327原工件 hash；正式2.0比较仅4批准增量/20新增定义。生成器只写 current；fixed SOURCE_PATHS 为23项；same `$id` 两独立 strict Ajv；API-01–12/health 的原 operation 逐对象相等，API-13 JSON-only/2.1身份。 |
| 正式源与流程审查 | 两 mode/生成方式/locator/path分支封闭；active与不完整任务分支明确；当前原文/身份/映射和证据 fixture 负例实跑。helper 明示不是生产自然语言安全引擎；后续自然语言、CAS/Dexie/ZIP/UI实现缺失不列 Task1A。 |
| 自有四例 `quality-probe.mjs` | harness exit0。正向 approve/generate均exit0且冻结后零写；A-01漂移的approve/generate/lint均exit0；B-01新receipt故障留下单一partial文件；已有OpenAPI故障完整回滚。未重复规格8组/27条探针或全仓门禁。 |
| 真实树边界 | 四例隔离前后真实 contracts 全文件 SHA 集完全相等。真实 formal 2.1 baseline 与 approval 文件均不存在。`git diff --check`通过。 |

独立 evidence：`temp/ccr13-quality-review/quality-probe.mjs`、`quality-probe.log`、`quality-probe-result.json`、`partial-write-fault.cjs`。隔离副本为本树 `temp/ccr13-quality-review/isolated-cli/`；每次复制/CLI调用前校验解析绝对路径在自有隔离根内且不同于真实 contracts，没有递归删除证据。复核脚本可用一个新的安全 run ID 创建另一批副本：`pnpm exec node temp/ccr13-quality-review/quality-probe.mjs root-recheck`（ID不可重复）；同一四例，不增加主题。

NOT RUN：根无缓存 check（root在其独占树负责，未挪用为本树结果）、其他包/消费者生成与build、Tasks2–9真实业务/Provider/自然语言mutation、Dexie/ZIP事务故障、浏览器/PDF/a11y、服务/网络/付费Key、真实 formal freeze。旧 QA/UX/Home 未重启。

## 5. 停止点

本次有限质量审查已结束。本文以独立 Conventional Commit 提交；报告自身 hash 由交付消息和 `git log -1 --format=%H -- docs/prd-v2/CCR13-QUALITY-REVIEW.md` 查核，不写入自身。提交后仅核 clean HEAD、contracts 对作者零 diff、真实 formal/approval不存在，然后停写。等待 root 对 A-01 的有限返修派工；不自行修生产、不启动 Task2 或重新全量审查。
