# CCR-13 主线 G01 Toast 生命周期修复候选

日期：2026-10-12（Asia/Shanghai）。状态：**作者交付候选 / clean STOP；待 root 独立复核与集成裁决**。不记录集成 PASS，不关闭 G01、EC-A01 或 Task7，不启动 Task8。

## 身份与范围

- 唯一工作树：`C:/Users/KAIR/.codex/worktrees/toast-lifecycle-repair/JDLENS-V2`。
- 唯一分支：`codex/toast-lifecycle-repair`；clean 起点 `1c22eb6b453254d27148a5f8d6b0f966b1bcb366`。
- 生产提交：`addccb05c9c1d2b7609f245ea595a6b1be61f195`，`fix(web): release toast timers on dismiss and unmount`。
- 自有测试提交及全部正式门禁受测 HEAD：`e732f1add4fcc63e8913b49814c067639da36e74`，`test(web): cover toast timer lifecycle regressions`。
- 本报告单独文档提交；最终交付 HEAD 和对受测 HEAD 的零源码差异记录在 ignored `final-receipt.json`。
- 仅三个交付路径：`apps/web/app/app/_components/Toast.tsx`、新自有 `apps/web/app/__tests__/toast-lifecycle-rework.test.tsx`、本报告。生产 diff 为 14 行新增、1 行替换。
- 完整读取本树 AGENTS、PRD-P00、Frontend TRD、M0 冻结/决策、获批 CCR13，以及主仓主持手册、最新集成状态和正式 ASSIGNED 提示词；未读取旧 JDLENS 实现。

## 原因与最小修复

原 `push` 启动 `setTimeout` 后丢弃句柄；`dismiss` 只修改状态，Provider 无卸载清理。主线原件 `temp/ccr13-expression-compat/main-gates/check.log` 显示：572 断言通过，但旧备份测试 JSDOM teardown 后定时器经 Toast 第 58/42 行调用 React 更新，产生 `ReferenceError: window is not defined`，实际 `check.json` nativeExit=1。原失败未被重跑覆盖。

现由各 Provider 私有 `useRef(Map)` 保存定时器句柄。`dismiss(id)` 先取消并移除该 id 的句柄，再保留原状态过滤；自动到期和原动作完成沿用同一 dismiss。Effect cleanup 仅取消该 Provider 的所有待执行句柄并清空 Map，不在卸载时更新状态。

保留原接口、通知记录、默认 4000ms / 有动作 8000ms、durationMs=0、显式时长、最多四条、原 JSX/类名/role=status或alert、回调先执行再 dismiss 和撤销行为。没有环境特判、全局错误吞掉、超时预算调整、skip、旧断言或配置修改。

## 自有确定性红绿

先新增并运行真实组件测试，再修改生产：首运行 nativeExit=1，实际执行 10 项，**5 failed / 5 passed**。失败是卸载后仍有 2 个任务、手动关闭后仍有 2 个（期望 1）、7999ms 内执行撤销后仍有 1 个、一个 Provider 卸载后仍有 2 个（期望另一个的 1）、StrictMode 卸载后仍有 1 个。

其余五个正控首次即绿：普通 4000ms、动作 8000ms 自动关闭且不调用撤销、durationMs=0、显式 1250ms、最多四条与 ARIA/外观。最小生产修复后同一个测试文件实际 **10 passed / nativeExit=0**；最终完整 Web 测试再次包含全部十项。清理 fake clock 仅在每项断言之后，未改旧 setup 或 Vitest 环境。

红绿使用完全相同测试字节 SHA-256：`1bd8a009e6d57e6051d1fff4b17af3c422ad3c69329ccf9444f54b031d7b781d`。

## 固定提交正式验证

所有源码/测试在门禁前独立提交；以下命令由仓库根目录串行执行，开始/结束均为 clean `e732f1add4fcc63e8913b49814c067639da36e74`，不使用 Turbo 缓存。

| 实际命令 | native exit | 包装耗时 | 实际结果 |
| --- | ---: | ---: | --- |
| `pnpm --filter @jdlens/web run lint` | 0 | 11.027s | ESLint 无错误 |
| `pnpm --filter @jdlens/web run typecheck` | 0 | 17.956s | TypeScript 无错误 |
| `pnpm --filter @jdlens/web run test` | 0 | 45.415s | 56 文件 / 582 断言 = 原 55 / 572 + 新 1 / 10；无 Vitest 未处理异常 |
| `pnpm --filter @jdlens/web exec vitest run app/__tests__/data-backup.test.tsx app/__tests__/assembly-assets-undo-rework.test.tsx` | 0 | 12.697s | 原 backup 16 + 原 Undo 2，全部通过；并发赢家完整保持与普通撤销真实执行；无 Vitest 未处理异常 |
| `pnpm --filter @jdlens/web run build` | 0 | 109.251s | 正常 Next.js 16.3.8 webpack production build；原 20 静态页生成 |

安装仅本树 `pnpm install --offline --frozen-lockfile`，nativeExit=0，462 reused / 0 downloaded；锁和 manifest 字节保持。Web 无独立 `test:contract` 脚本；本任务不运行全仓/契约生成链，后续候选与真正 main 门禁由 root 完成。

完整测试/定向备份日志保留原 JSDOM 下载导航 `Not implemented: navigation` 提示；完整测试另有 Node localstorage warning 与既有模板兼容/回退提示。它们未被过滤或吞掉，nativeExit=0 且无 Vitest unhandled-error 段。构建保留首次无 cache 提示，未改变构建行为。

## 原件与保护证明

全部 ignored 证据在本树绝对目录 `C:/Users/KAIR/.codex/worktrees/toast-lifecycle-repair/JDLENS-V2/temp/toast-lifecycle-rework/`：

- `baseline.json` 保存起点 1851 个 tracked 文件的物理 SHA；除唯一生产 Toast 外，1850 个既有受保护文件逐字节一致，含全部旧测试/support、所有 packages/API/contracts、锁/根配置和旧文档。
- `red.log/.exit/.receipt.json`、`first-red.test.tsx` 保留首次真正 5 红；`green.log/.exit/.receipt.json` 保留同测试修后十绿。pnpm 首红尾注 `Command vitest not found` 在十项实际执行之后，不能把这次 assert 红误记为零测试装置失败。
- `final-web-{lint,typecheck,test,build}.log/.exit/.receipt.json`、`final-backup-undo.log/.exit/.receipt.json` 保存原 stdout/stderr、native exit、受测身份和耗时。
- `web-lint.log/.exit/.receipt.json` 单列首次门禁包装数组传参装置失败：pnpm 报 Unknown option，native1，业务 lint 没有运行。同一源修改包装参数传递后才产生上述 `final-*` 正式证据，无生产变更。
- `upstream-originals-verified.json` 保存 root 原五主题/配置/首红和真正主线首失败 log/check.json 的 SHA；只读原件。首次查找不存在的上游 `check.exit` 已在 `upstream-lookup-note.json` 单列，随后读取实际 `check.json` 确认 nativeExit=1，不凭缺失文件推断成功。
- `after-gates-identity.json`、`test-output-scan.json`、最终 `final-receipt.json`、`artifact-manifest.json` 保存保护范围、来源与测试 SHA 相等、输出扫描、最终 clean/source 零差异及全部本地工件哈希。

原 Toast SHA-256：`0cd7c7b5fa6a6fe9fd11c7e4860ccefb668a8365e7e7cabd1127d6a4d80dc5f2`。

修后 Toast SHA-256：`e50fa1ed2cd09b778621ced0471f3a5cc9d63a6fb7dad10d8fdc1a45459dddc2`。

真正 main 首失败 log SHA-256：`d86623866c6537a0606326e4427b4701be1d0b2b5947729605fa79b84dc3dde8`，未写入或覆盖 root 原件。

## 停点

仅有限作者验证已完成；没有发现需要扩大本修复范围的新问题。报告提交后保持 source/test 字节不变、clean STOP。未 merge/push/部署，未组合 API，未启动服务，未操作用户浏览器/IndexedDB 或 root 服务，未重启 Task6 审查。root 随后独立重放其原五 assert、审生产/责任边界并完成组合候选与真正 main 门禁，才可决定接受和关闭登记项。
