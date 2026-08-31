# Backend M3 集成三审

> 日期：2026-08-31  
> 候选：`codex/backend-m3@13f6ae90205b844154d6e27d2c61cff50942a976`  
> 返修起点：`e589eb9036c3f7bd2f4ebd3bf8dcaeda20d54511`  
> 集成裁决：**CHANGES_REQUIRED**

## 1. 结论

本轮真实关闭了 R2 报告中的五个固定反例，unknown trait、SSE completed data、注入输出和三类 mutation controls 也不再是假测试。但三道事实防线仍由有限正则与词表驱动；换用未枚举的等价表达后，API-08 继续接受严重事实变化，API-07 继续输出招聘结果概率。与此同时，正常 E2 重排和正常面试建议还会被误杀。

因此 Backend M3 继续 `CHANGES_REQUIRED`，不得合并或启动 Backend M4。

## 2. 独立验证结果

- 分支、HEAD、单提交范围和交付摘要一致；候选工作区干净。
- 变更集中在 `apps/api/**` 和两份 M3 报告；冻结契约、前端、共享包及 lockfile 相对返修起点零改动。
- `pnpm --filter @jdlens/contracts run check`：通过，12 APIs、107 schemas、118 fixtures，breaking check 通过。
- 强制重新构建后复跑真实 Fastify JSON 路由，以下反例仍稳定重现。
- `pnpm --filter @jdlens/api test`：69/69 通过。
- `pnpm --filter @jdlens/api test:contract`：37/37 通过。
- `TURBO_FORCE=true pnpm run check`：通过；lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 `0 cached`。
- `git diff --check` 通过；门禁结束后 `git status --short` 无输出。
- 独立深度审查：3 critical、4 warning、1 info，详见 `M3-Backend-Code-Review-R3.md`。

## 3. 阻塞项

### B-R3-01：量化事实关系与单位仍 fail open

`quantitativeFacts()` 只覆盖有限单位和动词。源文与候选同时落出正则时，两边 tuple 都为空；旧 `factSpans()` 只看到相同数字，于是事实变化被判等价。

真实 API-08 以 HTTP 200 保留 proposal：

- `耗时缩短 20%` → `耗时延长 20%`；
- `处理耗时减半至 12 分钟` → `处理耗时翻倍至 12 分钟`；
- `接口延迟从 300ms 降至 120ms` → `...增至 120ms`；
- `300ms/120ms` → `300s/120s`。

返修要求：不能把“双方都未分类”当作等价。以每个数字 span 为锚点绑定邻近 metric、方向、比较关系、from/to 角色和开放式单位；无法分类但文本发生非格式变化时必须拒绝或降为 E3。加入未知单位、关系同义/反义词和单位替换的独立变异矩阵。

### B-R3-02：request-scoped 专名账本仍漏掉常见实体

普通无后缀中文实体、Title/CamelCase 英文实体和结构化字段别名不在固定后缀/技术词表中，因此仍可被替换。

真实 API-08 以 HTTP 200 保留 proposal：

- `Led migration at Acme` → `Led migration at Globex`（请求结构化字段含 `Acme`）；
- `服务星河客户完成迁移` → `服务银河客户完成迁移`；
- `主导飞书迁移` → `主导钉钉迁移`；
- `Datadog` → `NewRelic`。

返修要求：从结构化 Resume/JD 构建带实体类型与别名的账本，再将自由文本引用对齐到该账本；支持普通 Title/CamelCase、未知中文实体和结构化原值。未知实体替换必须 fail closed 或降为 E3，不能继续依靠封闭词表追加特例。

### B-R3-03：招聘结果与概率同义表达仍可绕过

真实 API-07 以 HTTP 200 接受：

- `你获得录用的希望很大`、`这次面试十拿九稳`；
- `收到录取通知的几率很大`、`进入下一轮的概率为 90%`、`终面通过率 80%`；
- `There is a strong likelihood of an offer.`；
- `We have high confidence you will receive an offer.`；
- `You have a strong likelihood of landing the role.`。

返修要求：建立“招聘结果概念 + 概率/确定性 modality + 语义关系”的检测层，覆盖录取、offer、岗位获得、面试轮次/进入下一轮，以及几率、希望、把握、置信度、likelihood/confidence 等表达。不能只追加完整短语。

## 4. 误杀与评测门槛

以下合法内容当前被拒绝，也必须修复：

- 保留 `星河计划` 和 `核心系统` 的正常 E2 重排；
- `批处理耗时` → `批处理处理时间` 这类事实等价 metric 表达；
- `面试中有机会向团队提问`、`Use the interview as a chance to explain your work.` 这类行动建议。

25 个 eval 仍对上述严重漏放报告 25/25、`severeFactErrors=0`。下一轮必须使用独立于实现词表的数据矩阵，同时加入违规阴性样例和合法正对照；任一违规 proposal 被保留时，case 必须失败且 severe error 大于零。

用于 mutation test 的 `m3Safety` 关闭开关不应暴露在生产 `buildApp` 公共选项中；移到测试专用依赖或在非测试环境拒绝关闭安全边界。

## 5. 下一次交付门槛

Terra 只能在原目录、原分支继续返修；不得修改冻结契约、前端或共享包，不得启动 Backend M4、push 或合并。重新交付时须提供：

1. 新 HEAD 与原子提交列表；
2. B-R3-01～B-R3-03 的真实 JSON/SSE 路由先失败后通过证据；
3. 未登录单位/关系/实体/招聘表达的独立变异矩阵，以及合法 E2/建议正对照；
4. eval 防线移除元测试，证明每个类别不依赖单个固定短语；
5. contracts check、API lint/typecheck/test/test:contract/eval/build、强制无缓存根门禁和 `git diff --check`；
6. 禁止目录零改动和干净工作区证明。
