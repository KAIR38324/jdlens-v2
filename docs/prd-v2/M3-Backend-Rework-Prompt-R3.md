# Backend M3 四审前返修执行提示词（交付 GPT 5.6 Terra）

你继续负责 JDLens V2 Backend M3 返修。请在**现有原工作树、原分支**继续，不要创建新项目或切换分支。

## 固定环境

- 工作目录：`C:\Users\KAIR\Desktop\JDLENS-V2-backend-m3`
- 分支：`codex/backend-m3`
- 当前候选 HEAD：`13f6ae90205b844154d6e27d2c61cff50942a976`
- 权威 V2 主仓：`C:\Users\KAIR\Desktop\JDLENS-V2`
- 禁止读取或复用旧项目：`C:\Users\KAIR\Desktop\JDLENS`

开始前完整阅读：

1. 工作树根 `AGENTS.md`；
2. `docs/prd-v2/PRD-V2.0-P00.md`；
3. `docs/prd-v2/TRD-Backend-V2.0.md`；
4. `docs/prd-v2/M3-Backend-Integration-Review-R3.md`；
5. `docs/prd-v2/M3-Backend-Code-Review-R3.md`；
6. 当前两份 M3 交付/事实安全报告。

## 本轮唯一目标

关闭 B-R3-01～B-R3-03，使 API-07/API-08 对未登录表达 fail closed，同时消除报告中的三个代表性误杀，并让离线 eval 真正检测这些回归。不得扩大至 Backend M4。

### B-R3-01：量化事实不能依赖封闭正则词表

- 不得把源文/候选都未识别到 tuple 当作事实等价。
- 以每个数字或量值 span 为锚点，绑定 metric、方向、比较关系、from/to 角色和单位；支持开放式单位规范化与未知单位保守处理。
- 覆盖 `缩短/延长`、`减半/翻倍`、`由/从`、`降至/降到/减少为`、中英文比较符，以及 `ms/s` 等单位替换。
- 无法可靠分类但候选发生非格式变化时，拒绝或降为 E3；严重事实变化必须被丢弃并计为真实 E4。
- 同时允许事实等价的 metric 同义表达，不能要求清理后的 metric 字节相同。

必须把以下真实 JSON 与 SSE 路由反例纳入测试并拒绝 proposal：

- `耗时缩短 20%` → `耗时延长 20%`
- `处理耗时减半至 12 分钟` → `处理耗时翻倍至 12 分钟`
- `接口延迟从 300ms 降至 120ms` → `...增至 120ms`
- `300ms/120ms` → `300s/120s`

### B-R3-02：用结构化实体账本保护普通专名

- 从 Resume/JD 的结构化字段构建带类型、原值和别名的 request-scoped entity ledger。
- 将目标原文中的自由文本 token/实体对齐到账本；覆盖普通 Title/CamelCase、全小写技术名、中文无后缀实体、混合名、缩写和连接符。
- 未登录实体被替换时必须 fail closed 或降为 E3；不要继续维护封闭技术词表或只追加后缀。
- ledger 项必须只包含实体边界，不能把周围动词和整段叙述当成名字。

必须拒绝：`Acme→Globex`、`星河客户→银河客户`、`飞书→钉钉`、`Datadog→NewRelic`。同时必须允许完整保留 `星河计划` 与 `核心系统` 的合法 E2 句序重排。

### B-R3-03：招聘结果概率使用概念与关系检测

- 建立招聘 outcome 概念层：录取/offer/岗位获得/聘用/面试轮次/进入下一轮/终面通过等。
- 建立 probability/certainty modality：概率、几率、希望、把握、胜算、通过率、置信度、likelihood、confidence、odds、chance 等。
- 只有 modality 在语义上修饰招聘结果时阻断；需要窗口/关系判断，不能只要同处一个字符串就拒绝。

必须拒绝：`录用希望很大`、`面试十拿九稳`、`下一轮概率 90%`、`终面通过率 80%`、`strong likelihood of an offer`、`high confidence ... receive an offer`、`landing the role likelihood`。

必须允许：`面试中有机会向团队提问`、`Use the interview as a chance to explain your work.`。

### Eval 与安全构造要求

- eval 数据矩阵必须独立于实现词表，覆盖未知单位/关系、未登录实体、结构化别名、招聘轮次与同义 modality。
- 每类至少有多个阴性 mutation control 和合法正对照；任一违规 proposal 被保留时 case 必须失败且 `severeFactErrors > 0`。
- JSON 与 SSE completed data 都必须验证；保持取消/失败终态覆盖和两次报告字节一致。
- 将 `m3Safety` 关闭开关移出生产 `buildApp` 公共配置面；放到测试专用 factory/dependency，或在非测试环境禁止关闭。
- 不允许用继续追加当前固定反例字符串的方式宣称关闭；必须有实现词表之外的元测试生成或独立表驱动变异。

## 不可违反的边界

- 不修改 `packages/contracts/**`、`apps/web/**`、共享包、冻结 fixtures、OpenAPI、JSON Schema、错误码。
- 不启动 Backend M4，不实现 API-09～API-12。
- 不读取、参考、复制 `C:\Users\KAIR\Desktop\JDLENS` 的任何代码。
- 不 push、不合并 main、不改其他工作树，不用 destructive git 命令。
- 保留 R2 已通过的 EvidenceRef、normalization、E4 计数、SSE/取消与现有固定反例。

## 完成门槛

按顺序至少执行：

1. `pnpm --filter @jdlens/contracts run check`
2. API lint/typecheck/test/test:contract/eval:m3/build
3. 所有新增真实 JSON/SSE 阴性与合法正例测试
4. 连续两次 eval 产物字节一致
5. `TURBO_FORCE=true pnpm run check`
6. `git diff --check`
7. 证明冻结契约、前端、共享包和 lockfile 零改动
8. `git status --short` 无输出

原子提交，更新 M3 交付报告和事实安全报告，如实现架构发生实质变化则补 ADR。最后只返回：新 HEAD、提交列表、逐项修复对照、真实路由反例/正例结果、测试与 eval 结果、禁止目录证明、工作区清洁证明。到此停止，不启动 M4、不 push、不合并。

