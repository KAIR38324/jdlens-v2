# Frontend M1 最后一次定向返修提示词

继续在原工作树 `C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m1`、原分支 `codex/frontend-m1`、当前 HEAD `437cd030e0c2504524995722f4d19bb01a991164` 工作。

这是 Frontend M1 最后一次定向返修。只关闭 `M1-Frontend-Integration-Review-R4.md` 的 F-R4-B01 与 F-R4-B02；不得扩大范围、启动 M2、修改后端或冻结契约。

## F-R4-B01：损坏草稿清理 CAS

- `loadResumableDrafts()` 的损坏项返回同一次行读取所得的 `id + rowUpdatedAt`，不能只返回 id。
- 清除使用 `deleteTaskStateCAS(id, rowUpdatedAt)`。
- stamp 冲突时保留新版本、刷新列表并显示明确提示。
- 测试有效/损坏混合列表，以及读取后另一标签页把同一 id 更新成有效 payload再点击清除；必须证明新版本不被删除。

## F-R4-B02：创建进行中冻结写入口

- 点击创建时同步设置 ref 门闩，不能只依赖异步 React state。
- creating 期间阻止 `patchDraft`、步骤跳转、AI assist 与候选采用等所有向导写入口。
- 内容容器在 `creating || conflicted` 时 inert，前后步骤按钮显式 disabled。
- 使用延迟的 `createEntityAndCommitTask` 做行为测试：创建等待期间的导航/输入不会发生，最终实体等于最后成功保存的快照，不产生晚到写入或丢字段。

`decodeWizardFormState` 的 envelope 顶层严格校验与 `getFrozenSchema` 可变引用已列为 M5 非阻塞项；可以在不扩大改动的情况下顺手安全修正，但不得因此引入新的架构重写或延迟本轮交付。

完成后执行：contracts check、local-data/web 单测、上述定向测试、Playwright 2f/2g、`TURBO_FORCE=true pnpm run check`、`git diff --check`、禁区零改动与工作区清洁检查。原子提交并更新交付报告，然后停止，不 push、不合并 main。
