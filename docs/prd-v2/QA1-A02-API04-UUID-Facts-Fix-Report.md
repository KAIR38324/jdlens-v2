# QA1-A02 API-04 UUID 事实误判修复候选

- 分支：`codex/qa1-a02-api04-uuid-facts`
- 起点：`main@0a3ca93e7c4884190094498f661acf1f56a626a9`
- 状态：功能候选，待集成负责人独立复审；未合并、推送或部署。

## 问题与复现

API-04 的 `validateResumeResult` 将完整 `draft` 序列化后送入事实检查。教育和技能条目的 `itemId` 是冻结契约规定的 UUID 结构标识，不是简历原文中的事实；含数字的合法 UUID 因数字未出现在原文中而被误判，Provider 两次返回同一合法结果后，路由返回 `PARSE_AI_OUTPUT_INVALID`。

新增 `apps/api/src/api04-uuid-facts.contract.test.ts` 从冻结夹具建立符合 `ResumeStructureResult` 的合成简历，调用真实 Fastify API-04 路由。红绿回归使用同一命令：

```text
pnpm --filter @jdlens/api exec tsx --test src/api04-uuid-facts.contract.test.ts
```

修改前为 1/2：同一原文和 Provider 输出在纯字母教育/技能 UUID 下返回 200，换成普通含数字 UUID 后返回 502 / `PARSE_AI_OUTPUT_INVALID`；修改后为 2/2，两者均返回 200，且 `fieldEvidence.itemId` 仍准确指向输入的 `blockId`。

## 修复边界

仅在 API-04 的简历事实扫描中跳过冻结 `ResumeContent` 各结构条目的 `itemId`，以及自定义分组的 `sectionId`。其余草稿内容继续使用原有 `protectedFacts` 与源文对照；API-06 路径不变。Schema 校验和 EvidenceRef 原文块验证保持原流程。

真实路由阴性回归分别注入原文没有的 `99%` 指标、`2025` 日期、公司、学校、职位，以及放在 `details.itemId` 可编辑字段下的数字 `99`。每项均在一次修复后返回 502 / `PARSE_AI_OUTPUT_INVALID`，确认排除规则没有覆盖正文或可编辑详情事实。

## 验证

- 定向回归：新增 2/2 通过；修复前正例按预期失败。
- API lint：通过。
- API typecheck：通过。
- API test：串行重跑 96/96 通过。
- API test:contract：51/51 通过。
- API build：通过。
- 冻结契约 `check`：12 API、107 Schema、118 fixture 和 breaking check 通过；未修改契约文件。
- 仓库根级 `pnpm run check`：lint 9/9、typecheck 16/16、test 16/16、test:contract 9/9、build 8/8 全部通过；API 相关任务为 cache miss，部分未修改工作区使用 Turbo 缓存。
- `git diff --check`：通过。

首次并行运行 API 全量测试与契约 `generate` 时，两个 M3 评测测试在生成过程中读取 Schema，遇到临时 `ENOENT`。已在契约生成结束后串行重跑全量测试，以该次结果为最终门禁。
