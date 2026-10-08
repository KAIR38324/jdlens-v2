# QA1-A04 / T19 投递历史快照展示修复候选

- 日期：2026-10-08（Asia/Shanghai）。
- 所有者：独立前端修复作者；原 Luna T19 测试作者未参与生产修复裁决。
- 工作树：`C:\Users\KAIR\.codex\worktrees\qa1-a04-application-history\JDLENS-V2`。
- 分支：`codex/qa1-a04-application-history`。
- 基线：`1ad36592503ce3098ad24c8a9c8635f50e527dd5`。
- 状态：修复候选，等待主持人独立复审、合并与真实 main 直接回归。

## 缺陷和修改

PRD F10-AC07 要求关联简历或 JD 删除后，投递仍有可理解的历史快照或已删除引用。真实删除流程已将 FK 置空并保留 `linkedAssetSnapshots`，但详情组件 `LinkedAsset` 在 FK 为 null 时提前返回“未关联”，把历史证据隐藏。

修复仅改变 `ApplicationDetailPanel.tsx`：

1. FK 为空时，deleted 快照可独立展示为“已删除（快照：标题 @ 公司）”；没有删除证据时仍显示“未关联”。
2. FK 非空时，快照必须匹配同一 `assetType + assetId`，防止拿同类旧资产名称冒充缺失引用。多个同类删除快照按 `capturedAt` 取最新，不修改持久化数组。
3. 当前实体存在时优先显示当前实体信息。
4. 没有新建任何资产链接，删除快照不会被伪装成可打开的现存实体。

## 所有权边界

完整差异限定四个文件：

- `apps/web/app/app/applications/_components/ApplicationDetailPanel.tsx`。
- 自有组件测试 `apps/web/app/app/applications/__tests__/applications-history.test.tsx`。
- 自有浏览器测试 `apps/web/e2e/qa1-a04-application-history.spec.ts`。
- 本报告。

原红测 `apps/web/e2e/pre-uat-workflow-applications-history.spec.ts` 零修改；`packages/contracts`、`apps/api`、全部共享包、根配置/锁文件、主持人文档零修改。未改变 Next.js 路由、handler、配置或构建行为。

## 红绿证据和覆盖

初始新增组件反例在未修改生产实现的基线执行：8 项中 5 FAIL、3 PASS，exit 1。失败包括双 deleted 快照被显示为未关联、缺失引用误用其他资产快照、最新删除历史以及实体重载后展示。首次执行曾因 jsdom 将 `import.meta.url` 转成 HTTP URL 导致夹具加载错误；改为工作目录解析后才取得上述产品红测证据，该夹具错误不计为产品缺陷。

最终组件组 8 项全部通过；覆盖从未关联、deleted JD/简历、未 deleted 的解除关联、有效引用、缺失引用有/无对应快照、同类多快照和重载保存实体。曾额外构造 JD.company=null 夹具，但冻结 JD 契约要求非空字符串；根构建正确拒绝该不合法夹具，因此删除这个无契约基础的测试，不计为产品缺陷或需求变更。

自有 Chromium 场景把合成实体种入真实 IndexedDB，验证从未关联、有效 JD/简历、双 deleted 快照、缺失引用；随后刷新带详情 ID 的 URL，确认 JD/简历历史仍展示且无 pageerror。它验证持久化展示恢复，不冒充真实简历删除流程；原 Luna T19 继续负责真实 JD 删除、ZIP、自定义字段和刷新链路。

## 验证命令

| 命令 | 结果 |
|---|---|
| `pnpm --filter @jdlens/web exec vitest run app/app/applications/__tests__/applications-history.test.tsx`（生产修复前） | 5 FAIL / 3 PASS，exit 1 |
| 同一组件测试（初次修复后） | 8/8，exit 0 |
| `pnpm --filter @jdlens/web run lint`（最终修改后） | exit 0 |
| `pnpm --filter @jdlens/web run typecheck` | exit 0 |
| `pnpm --filter @jdlens/web run test` | 40 files / 497 tests，exit 0；附加无效公司夹具删除后的最终结果另见根门禁 |
| `pnpm run contracts:check` | 12 APIs / 107 schemas / 118 fixtures，breaking check 通过，exit 0 |
| `pnpm --filter @jdlens/web run build` | exit 0；此前自有 E2E 夹具将快照传给创建工厂导致 TS2353，修正为已保存 Application 字段后重新构建通过 |
| `pnpm run check` | exit 0；lint 9/9（8 cached）、typecheck 16/16（14 cached）、test 16/16（14 cached，Web 实际执行 497/497）、test:contract 9/9（9 cached）、build 8/8（8 cached） |
| `pnpm --filter @jdlens/web run build:e2e` | exit 0；在根门禁之后重建 E2E 配置 |
| `pnpm --filter @jdlens/web exec playwright test e2e/pre-uat-workflow-applications-history.spec.ts e2e/qa1-a04-application-history.spec.ts e2e/m4-applications.spec.ts --project=chromium` | 最终 10/10，exit 0，25.7s；原 T19 1/1（3.4s）、自有历史恢复 1/1、既有投递 8/8 |
| `git diff --check` | exit 0 |

Web 没有独立 `test:contract` script；冻结契约检查为实际已执行证据，不把无脚本的 pnpm filter 返回值计成测试通过。Web 单测中的已有 jsdom navigation/Node localstorage warning 不影响退出码，不是本修复新增失败。

浏览器首轮为 9 PASS / 1 FAIL，原 T19 和既有投递均通过；自有“缺失引用且无快照”夹具经 `createApplication` 自动带上有效关联快照，实际页面正确展示该快照，和测试设想不一致。明确把该合成已保存实体的快照集合置空，并等待详情 URL 含实体 ID 后再刷新，保持原严格展示断言，重跑同一 10 项全部通过。浏览器用 CI 串行启动生产 Web + fixture mock server，并清除代理环境、设置 NO_PROXY；本流程是本地 IndexedDB 能力验证，不调用真实 Provider。

最终自有 E2E 修改后 typecheck exit 0。一次在 Playwright 尚未结束时并行运行的 lint 扫到了其生成的临时 trace JS；这是测试产物污染，浏览器结束清理临时文件后再次运行原 lint 命令 exit 0，不改 ESLint 规则。`Get-NetTCPConnection -LocalPort 3100,4010 -State Listen` 未返回监听连接，固定端口已释放。根门禁是普通缓存模式，不声称五阶段零缓存，最终强制无缓存主线检查仍由集成负责人负责。

## 交付停止点

本报告仅记录作者证据，不自行记录集成 PASS / REVIEWED。候选精确 HEAD 通过交付消息提供；主持人仍须独立查完整 diff、验证边界、复跑原 T19，合并后在真实 main 回归，并完成持续目标中的最终无缓存门禁和完整浏览器验收。没有 merge、push、部署、发布或真实付费 Provider 调用。
