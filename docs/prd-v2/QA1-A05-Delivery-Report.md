# QA1-A05 / T28 清空确认词修复交付候选

- 日期：2026-10-08（Asia/Shanghai）。
- 状态：修复作者交付候选，待主持人独立复审、主线合并及主线直接回归；作者不裁决 PASS / REVIEWED。
- 独占工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-qa1-a05`。
- 分支：`codex/qa1-a05-clear-confirmation`。
- 起点：`1ad36592503ce3098ad24c8a9c8635f50e527dd5`（开始时 clean）。
- 生产与测试提交：`5abfafea609e974200b3e84a36183f77f591d431`。此后的交付报告提交仅增加本文；最终交付 HEAD 以 `git rev-parse HEAD` 为准。

## 需求与根因

PRD F13 明确规定清空全部数据需输入确认词并说明不可恢复，F13-AC06 不允许普通点击误触；Frontend TRD §6.13 同样要求明确确认词。旧 BackupPanel 使用通用 ConfirmDialog，只需连续点击打开与“永久清除”，没有输入字段。

主持人在真实 `main@15893ac` 独立重跑 T28：数据关系、取消、刷新后业务为空与 Key 按告知保留断言都通过，仅末尾缺输入框断言失败。本修复作者新增确认词单测后，在未修改生产实现时执行定向命令，5/5 因找不到确认词输入框失败（exit 1），再完成修复。

## 改动与边界

- `BackupPanel.tsx` 仅将全业务数据清空弹窗切换到专用 `ClearBusinessDataDialog`。备份恢复继续使用原通用确认组件，清空仍调用原 business gateway 的 `clearAll()`。
- 专用弹窗复用现有 Dialog 的标签、焦点、Escape 与遮罩关闭；输入“永久清除”精确相等才启用按钮，动作回调再次验证确认状态，同步提交锁防重复执行。每次弹窗关闭即卸载，重新打开从空词开始。
- 原提示“不可撤销”“API Key 保存在独立密钥库，不受此操作影响”保持准确；清空期间入口继续禁用，失败后需重新输入。没有调用 secrets gateway。
- 新增 5 条组件测试覆盖空词、错误词、近似词/前后空格、正确词后再次删除、取消/Escape/遮罩关闭后重开、异步清空期间重复入口、清空失败后重开。
- 主持人明确批准的既有测试流程适配：`data-backup.test.tsx` 仅在两次原“永久清除”调用前各增加一行输入；`m1-flow.spec.ts` 第 7 条仅增加 disabled→输入→enabled 三行。全部原数据、事务与恢复断言保留。
- Luna 原 `pre-uat-api-data-clear.spec.ts` 零改动。实际基线已有 `hasTypedConfirmation` 条件分支，会在发现输入框时先断言禁用、输入确认词并断言启用，再点击；不存在必须由本作者改写原测的冲突。
- 契约、API、共享包、扩展、锁文件及主持人的 `INTEGRATION-STATE.md` 零改动。未 merge、push、部署、发布或调用真实 Provider。

## 命令与结果

所有命令均从本工作树根目录执行。代码门禁对应 `5abfafea609e974200b3e84a36183f77f591d431`；首次红测及定向 21/21 在此提交之前、相同实现工作区执行。

| 命令 | 结果 / exit |
|---|---|
| `pnpm install --frozen-lockfile --offline` | 成功，exit 0，锁文件零改动 |
| `pnpm --filter @jdlens/web exec vitest run app/__tests__/data-clear-confirmation.test.tsx`（生产修复前） | 5 failed / 5，缺确认词输入框，exit 1 |
| `pnpm --filter @jdlens/web exec vitest run app/__tests__/data-clear-confirmation.test.tsx app/__tests__/data-backup.test.tsx`（修复后） | 21 passed / 21，exit 0 |
| `pnpm --filter @jdlens/web run lint` | exit 0 |
| `pnpm --filter @jdlens/web run typecheck` | exit 0 |
| `pnpm --filter @jdlens/web run test` | 40 files / 494 tests 全通过，exit 0 |
| `pnpm --filter @jdlens/web run build` | Next.js 16.3.1 production build 成功，exit 0 |
| `pnpm run contracts:check` | 12 APIs / 107 schemas / 118 fixtures 与 frozen 2.0.0 breaking baseline 通过，exit 0 |
| `pnpm run test:contract` | 9/9 tasks 成功，8/9 命中缓存，exit 0；不能作为无缓存全仓契约实测证据 |
| `pnpm --filter @jdlens/web run build:e2e` | E2E production build 成功，exit 0 |
| `pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-api-data-clear.spec.ts e2e/m1-flow.spec.ts --grep 'T28\|7\. 导出备份'` | Windows pnpm 参数转义使该轮仅选中原 T28，1/1 passed，3.5s，命令共 12.7s，exit 0 |
| `pnpm --filter @jdlens/web run test:e2e -- e2e/m1-flow.spec.ts --grep '导出备份'` | 单独补跑 M1 第 7 条，1/1 passed，5.4s，命令共 15.2s，exit 0 |

Web 与 contract-client 没有独立 `test:contract` script。额外探测 `pnpm --filter @jdlens/contract-client run test:contract` 返回“None of the selected packages has a test:contract script”（exit 0），不是测试通过，已以根契约门禁和 contracts:check 补验证。

既有 jsdom 下载导航未实现、Node localstorage-file 和 pnpm/npm 配置 deprecation 警告未导致失败；根 test:contract 的 Turbo 写缓存给出 standalone symlink 长路径 IO warning，9/9 tasks 仍成功。未跳过断言或调整 timeout。

## 浏览器验证与停止点

主持人明确授予固定 3100/4010 时段后执行上述两条，未运行其他浏览器组；设置 `NO_PROXY=127.0.0.1,localhost`、清空当前子进程代理变量、`CI=true`，不复用其他人的服务器。

原 T28 的母版/JD/定向简历/投递 ID 与外键、取消零损伤、输入确认词后清空、刷新后十个业务集合与任务状态为零、独立 secrets 库合成 Key 保留、页面不展示完整 Key 等原断言全部通过。M1 第 7 条导出→清空→检查→替换恢复的原断言全部通过。此处是作者的 Chromium 实测输入，不是主持人独立裁决；不代表真实 Provider 验证。

结束后 `Get-NetTCPConnection -State Listen` 过滤 3100/4010 无输出，已释放；Git 核对生产测试 HEAD 为 `5abfafea609e974200b3e84a36183f77f591d431`，只有未提交的本交付报告。报告提交后将保持 clean。

完整无缓存根门禁、完整 Chromium、跨标签清空与项目架构风险裁决由主持人独立执行。作者仅交付当前修复候选，不声明项目达到试用或公开发布门槛。
