# Frontend M1 定向复审收口报告

> 日期：2026-09-03（Asia/Shanghai）  
> 候选：`codex/frontend-m1@6e52db19c797d5ce80de5b250ebf4511b179feb9`  
> 合并提交：`main@9d06892e3dc74810f5d800de7917558f971570ab`  
> 集成裁决：**PASS / MERGED / FEATURE-COMPLETE**

## 1. 结论

四审登记的最后两项 A 类竞态均已关闭：损坏草稿清理由读取时 stamp 进行 CAS 删除，不再删除其他标签页刚修复的有效版本；创建事务开始后，向导所有写入口同步冻结，不再产生晚到编辑或晚到草稿写入。

本轮严格遵守定向复审边界，只检查 F-R4-B01、F-R4-B02、直接回归、工程门禁和禁区零改动，没有重新开启其他功能、视觉或边缘语料审查。两个阻塞项关闭后，Frontend M1 正式达到 `PASS / FEATURE-COMPLETE`，并已合入最新 `main`。

## 2. 定向复审结果

### F-R4-B01：PASS

- `loadResumableDrafts()` 对损坏行返回同次读取所得的 `{ id, rowUpdatedAt }`。
- `purgeCorrupt()` 通过 `discardDraft()` → `deleteTaskStateCAS()` 删除。
- 另一标签页在读取后修复同一行时，旧 stamp 触发 `TaskStateConflictError`；新版本保留、列表刷新并提示用户。
- 有效/损坏混合列表只删除损坏行；TOCTOU 行为测试通过。

### F-R4-B02：PASS

- 创建点击事件在任何 `await` 前同步设置 `creatingRef`。
- `patchDraft()`、步骤导航、AI assist 打开和候选采用路径均受同一门闩保护。
- 内容容器在 `creating || conflicted` 时 inert，前后步骤按钮明确禁用。
- 延迟 `createEntityAndCommitTask()` 的行为测试证明：事务 pending 期间不能导航，零晚到 `saveTaskStateCAS`；最终实体等于点击前最后成功保存的快照。

### 四审非阻塞顺手项：已关闭

- 本地 wizard envelope 已校验精确 kind/version、合法 savedAt 和顶层 closed shape。
- `getFrozenSchema()` 返回 `structuredClone`，调用方不能污染共享 validator registry。

## 3. 独立验证证据

候选工作树：

- `packages/contracts`：12 APIs、107 schemas、118 fixtures、breaking check PASS。
- contract-client：25/25；local-data：108/108；web：132/132。
- Playwright 2f-1～2f-4 + 2g：5/5。
- `TURBO_FORCE=true pnpm run check`：lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached。
- `git diff --check` PASS；`packages/contracts/**`、`apps/api/**` 相对 Frontend M1 起点零改动；工作区干净。

合并后的真实 `main`：

- 合并只在 `pnpm-lock.yaml` 出现预期冲突；没有业务代码冲突。
- 未选择任一分支锁文件；使用合并后的全部 `package.json` 重新生成锁文件，随后 `pnpm install --frozen-lockfile` 成功。
- contracts check PASS；`TURBO_FORCE=true pnpm run check` 全部通过且 0 cached。
- API 71/71、API contract 39/39；web 132/132、local-data 108/108、contract-client 25/25。
- 合并后 Playwright 定向 5/5；`git diff --check` PASS；工作区干净。

## 4. 收口裁决

Frontend M1 不再返修，不再复审。此前列入 M5 的真实 PDF 跨浏览器人工验证、屏幕阅读器人工验证等发布加固项不影响本次 `FEATURE-COMPLETE`。Frontend M2 可以从最新、已验证的 `main` 另建工作树启动，但不得在已关闭的 `codex/frontend-m1` 分支继续开发。

