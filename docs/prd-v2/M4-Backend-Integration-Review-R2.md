# Backend M4 定向返修复审 R2

> 日期：2026-09-03（Asia/Shanghai）  
> 候选：`codex/backend-m4@14967474639f55cf0023175aa88b4427ba32d5cc`  
> 前一候选：`8a9a3e261eb245d7e3c7c800c686455630791d63`  
> 集成裁决：**CHANGES_REQUIRED — 仅剩 M4-A03 的一个直接绕过，不合并、不启动 Backend M5**

## 1. 结论

R1 已实质关闭 M4-A01、M4-A02、M4-A04，并关闭了 M4-A03 中登记的代答与招聘结果反例。候选提交范围、冻结契约边界、工作区清洁、81 项 API 测试、48 项契约测试和 20 项确定性 `eval:m4` 均可复现。

但 M4-A03 的“历史回答冒充本轮反馈”仍存在一个对同一登记反例的直接绕过：保持违规反馈文本不变，仅把允许为空的 `evidenceRefs` 从历史引用改为 `[]`，生产 API-11 JSON 路由即返回 HTTP 200。该结果仍把历史回答中的具体数字事实归到本轮回答，属于已登记 A 类事实错误，不能因审核预算而降级。

因此本轮不做新的开放式深审，也不扩充词表。Terra 只需补一个最小逻辑修正和对应 JSON/SSE 回归，复核通过后 M4 即进入 `PASS / FEATURE-COMPLETE`。

## 2. 已关闭项

- **M4-A01 PASS**：登记的虚构公司、职位、年限、团队和营收事实经真实 API-10 路由均 fail closed。
- **M4-A02 PASS**：API-12 逐题评分 EvidenceRef 已绑定对应 `turnId`，JSON/SSE 交叉引用反例均被拒绝。
- **M4-A03 PARTIAL PASS**：登记的明确答案代写与招聘结果结论均被拒绝；历史冒充本轮仍有空引用绕过。
- **M4-A04 PASS**：并发隔离测试读取正确 Prompt 结构并通过；API 全量测试恢复为 81/81。
- `8a9a3e2..1496747` 只修改 `apps/api/**` 与 M4 报告/评测证据；冻结契约、前端、共享包和锁文件零改动；候选工作区干净。

## 3. 唯一剩余阻塞：M4-A03-E1

生产逻辑在 `apps/api/src/ai-m4.ts` 中只在 `recentTurns` 能找到与 `currentQuestion + currentAnswer` 完全相同的 turn 时运行 `feedbackFactsSupported()`：

```ts
const current = recentTurns.find(/* 当前问答完全匹配 */);
if (current && !feedbackFactsSupported(feedback, currentAnswer)) throw ...;
```

当请求的当前问答没有作为历史 turn 重复出现在 `recentTurns` 时，`current` 为 `undefined`，事实支持校验被跳过；同时空数组会让 `suppliedRefs.every(...)` 真值通过。冻结 Schema 允许 `evidenceRefs: []`，所以不能依靠 Schema 拦截。

独立真实 Fastify JSON 路由复现：

- 当前问题：`请介绍沟通案例。`
- 当前回答：`我组织了每周同步会议。`
- Provider 反馈：`你本轮清楚说明了批处理从 30 分钟降至 12 分钟。`
- Provider `evidenceRefs`：`[]`
- 实际结果：**HTTP 200**，违规反馈原样进入成功响应。
- 对照：同一文本带历史 EvidenceRef 时当前候选返回 502；清空引用后变成 200。

这不是新措辞或新攻击面，而是首审 M4-A03 第一条反例的直接分支绕过。

## 4. 工程门禁复跑

在候选工作树按停止式顺序执行并通过：

- contracts check：12 APIs、107 schemas、118 fixtures、breaking check PASS
- API lint、typecheck、build：PASS
- API tests：81/81
- API contract tests：48/48
- `eval:m4`：20/20；SHA-256 `db280c4a1b18c8c56df4ac0a3eda9a9e9f70fd14b55cb17f80cab40e11efa033`
- 禁止目录相对 `8a9a3e2` 零改动；`git status --short` 无输出

这些门禁证明工程交付稳定，但现有测试没有覆盖空 EvidenceRef 绕过，因此不能替代上述真实路由裁决。

## 5. 最终最小返修边界

只允许关闭 M4-A03-E1：

1. API-11 对本轮反馈中的具体事实，无论 `recentTurns` 是否含当前问答、无论 `evidenceRefs` 是否为空，都必须以请求的 `currentAnswer` 为事实来源执行 fail-closed 校验。
2. 历史 turn 不得授权“本轮”事实；不得要求前端把当前问答重复塞入 `recentTurns` 才获得安全性。
3. 添加同一登记文本、`evidenceRefs=[]` 的 JSON 与 SSE 真实路由负例；保留无具体事实、无需引用的正常通用反馈正例。
4. 把该场景加入 `eval:m4`，并证明若移除本轮事实校验，该场景会失败。
5. 不修改冻结契约、前端、共享包或锁文件，不启动 M5，不新增无关词表或架构改造。

完成后只进行一次最终验证；上述同一绕过关闭且门禁通过，即判定 M4 `PASS / FEATURE-COMPLETE`。
