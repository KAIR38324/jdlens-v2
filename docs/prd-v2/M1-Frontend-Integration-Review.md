# Frontend M1 集成复审报告

> 复审日期：2026-08-27（Asia/Shanghai）  
> 复审对象：`codex/frontend-m1@0990b4fb74e70b969172a592075f2860d863274a`  
> 起点：`82b9d54`  
> 集成裁决：**CHANGES_REQUIRED — 暂不合并**

## 1. 结论

Frontend M1 的正常流程、视觉基础、响应式、自动化可访问性和仓库质量闸门总体健康，但独立复审复现了五项会破坏 PRD/TRD 硬约束的问题，其中包括可把 E3 待确认推断直接写成简历事实的高风险缺陷。候选不得合入 `main`，也不得启动 Frontend M2；由 Kimi 在原工作树和原分支完成返修后重新交付。

本次复审没有修改 `codex/frontend-m1` 的业务代码、冻结契约或后端。独立 E2E 会重写七张已跟踪截图；这些仅由复审命令产生的文件变化已恢复到候选 HEAD，功能工作树最终保持干净。

## 2. 已通过项目

- 分支、HEAD、起点和九个原子提交与交付摘要一致。
- `git diff --check 82b9d54...0990b4f` 通过。
- `packages/contracts/**` 与 `apps/api/**` 相对起点零改动。
- 冻结契约仍为 2.0.0：12 APIs、107 Schemas、118 fixtures。
- `TURBO_FORCE=true pnpm run check` 独立执行通过；所有 Turbo 任务均为 0 cached。
- 单测总数与报告一致：web 55、domain 74、local-data 60、ui 43、contract-client 24、mock-server 54。
- Playwright 19/19 独立执行通过。
- Landing、向导、资产库、编辑器、预览和备份页面的三视口基础布局可用；未发现阻断级横向溢出或 axe 自动扫描错误。
- 当前候选与最新 `main` 的试合并只在 `pnpm-lock.yaml` 产生内容冲突；这是后续集成负责人重新生成锁文件即可处理的集成事项，不要求 Kimi 合并或改写 `main`。

## 3. 阻塞缺陷

### B-01：向导最后一次修改可在立即刷新时丢失

证据：

- `WizardClient.tsx` 仅在 draft 改变后启动 600 ms `setTimeout` 写入；effect cleanup 会清除计时器，没有 `pagehide`、`visibilitychange` 或等价持久化屏障。
- 现有 E2E 在刷新前显式等待 800 ms，因此没有覆盖风险窗口。
- 真实 Chromium 复现：先等待初始草稿保存，填写母版名称 `复审-即时刷新-不应丢失` 后在同一个 Playwright 操作中立即 `page.reload()`；重载后字段值为 `""`，新值已丢失。

影响：违反 PRD §14.2“自动保存必须处理刷新、崩溃、配额不足和多标签页并发”，也不符合交付报告“刷新/关闭恢复全部字段”的声明。

返修验收：

- 不依赖测试中的固定 sleep 掩盖窗口。
- 每次有效修改必须进入可靠的持久化队列；页面离开、刷新和组件卸载时不得把尚未落盘的数据标为“已保存”。
- 增加输入后立即刷新、立即站内跳转、重新打开页面的浏览器测试，并保留配额失败和多标签页语义。

### B-02：E3/unknown 候选可被当作事实采用，`missingQuestions` 被丢弃

证据：

- 冻结 `ResumeFieldAssistResult` 合法允许候选的 `evidenceLevel` 为 E1、E2、E3 或 unknown，并要求返回 `missingQuestions`。
- `assist.ts` 的 `toCandidates()` 复制所有候选，却没有保存或返回 `missingQuestions`。
- `CandidateCard` 对所有证据等级统一显示“采用”“编辑后采用”；无证据只显示提示，不阻止写入。
- 真实 Chromium 通过合法 API-02 SSE 注入 E3 候选与一条 `missingQuestions`：页面显示“AI 候选 · 证据等级 E3”、存在一个“采用”按钮、问题文本计数为 0；点击后，`主导百人团队并创造一亿元营收。` 被直接写入个人总结。

影响：直接违反 PRD §12.2：“E3 只能作为追问；E4 禁止生成陈述”，属于事实安全阻塞。

返修验收：

- 只有 E1/E2 候选允许采用或编辑后采用。
- E3 必须转成清晰可回答的问题；unknown 必须 fail-safe，不得提供事实写入动作。
- 完整展示并保留 `missingQuestions`，不得静默丢弃。
- 增加 E1、E2、E3、unknown、无证据和问题列表的单测及真实浏览器用例；断言 E3/unknown 无法写入 draft。

### B-03：AI 审核面板可能提交错误的任务状态

证据：

- `runFieldAssist()` 创建并持久化自己的 `taskId`，但返回值只有 `AssistState`。
- 请求完成后，`AiAssistPanel` 重新读取全部 `aiTask`，按 `updatedAt` 排序并取全局最新一条作为当前面板任务。
- 另一个标签页或并发面板只要在此间更新任务，采用 A 的候选就可能把 B 的任务标为 committed。

影响：破坏 AI task 状态机的审计、恢复和跨标签页一致性；用户操作与被提交任务不再具备确定关联。

返修验收：

- `runFieldAssist` 必须显式返回或回传本次调用创建的 `taskId`；禁止通过全局“最新记录”推断所有权。
- 增加两个交错运行任务的测试，证明采用 A 只提交 A，B 的状态不变。

### B-04：备份导入在主线程同步解压且没有资源预算

证据：

- `packages/local-data/src/backup.ts` 直接调用 `zipSync()`、`unzipSync()`，随后在调用线程完成 JSON、哈希和全量校验。
- `BackupPanel` 先把整个上传文件读入 `Uint8Array`；实现没有压缩文件大小、ZIP entry 数、单 entry 解压大小、累计解压大小或压缩比预算。
- `apps/web` 与 `packages/local-data` 中没有备份 Worker 实现。

影响：一个体积很小但压缩率极高的备份即可在验证 manifest 之前占用大量内存并长时间阻塞 UI，违反 TRD §1.2“备份校验和大数据统计在 Web Worker 中运行”和 §5.5 的流式处理要求。

返修验收：

- 备份导出、解压、哈希和校验移出 UI 主线程，或给出经实测等价的不阻塞分块架构。
- 在解压分配前/过程中强制压缩大小、entry 数、单 entry 和累计解压字节预算；超限用冻结错误语义安全拒绝。
- 增加高压缩比、超多 entry、超大 manifest/entity、损坏 ZIP 和 UI 心跳不被长任务阻塞的测试。

### B-05：替换恢复在后置复核失败时没有回滚

证据：

- `BusinessGateway.restoreEntities()` 的主体写入和首次索引同步在一个事务中，这一部分是正确的。
- 事务提交后，`restoreBackupZip()` 再调用 `gateway.rebuildSearchIndex()` 并执行完整性复核。
- 如果这个后置 rebuild 抛错，或复核得到 `integrity.valid === false`，旧数据已经被替换；函数没有恢复旧数据，后者甚至作为普通结果返回。

影响：违反 PRD F13“替换失败回滚”和 TRD §5.5 的单事务/可回滚导入顺序。界面报告“完整性复核失败”时，用户原数据可能已经不可恢复。

返修验收：

- 把数据变更、索引和可导致失败的完整性检查纳入同一可回滚事务，或使用 staging + 原子切换/明确补偿回滚。
- 任何 rebuild、完整性或配额故障后，原数据、索引、taskStates 和 meta 必须保持原样，且不得广播成功式数据清除事件。
- 增加写入后故障注入、索引失败、计数/依赖复核失败和配额失败测试，逐表证明旧世界完整保留。

## 4. 工程质量返修项

### Q-01：视觉证据测试会改写已跟踪文件，但不执行视觉回归比较

`visual-a11y.spec.ts` 使用 `page.screenshot({ path })` 覆盖仓库内证据图，没有 `toHaveScreenshot` 或其他像素/感知比较。独立运行虽然 19/19 通过，却改动了七张已跟踪 PNG，说明该测试既不能发现视觉漂移，也不具备干净工作树确定性。

返修验收：将运行时截图输出到忽略的 test artifacts，或固定数据/时间并采用明确基线比较；连续两次 E2E 后 `git status --short` 必须为空。若保留评审证据图，应由单独、可审计的更新命令生成，不能由普通测试静默覆盖。

## 5. 非阻塞观察

- 当前 PDF E2E 只把 `window.print` 替换为计数桩，证明“导出 PDF”触发打印入口，但没有生成并检查真实 PDF 的文本可选/可搜索、纸张尺寸和分页结果。M1 可继续采用浏览器打印路径，但交付报告应明确证据边界；后续需补至少一个真实 PDF 产物检查。
- 视觉表现已达到可用基线，Landing 的编辑台风格一致，移动端无横向溢出；移动编辑器仍是很长的单列操作流，可在后续视觉迭代改善，不作为本轮阻塞。
- 单测输出含 jsdom 的未实现 navigation stderr，测试仍通过。建议消除噪声，避免未来掩盖真实错误。

## 6. 重新交付要求

Kimi 必须在 `C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m1` / `codex/frontend-m1` 原分支返修：

1. 不修改 `packages/contracts/**`、`apps/api/**`，不合并 `main`，不 push，不启动 Frontend M2。
2. 为 B-01 至 B-05 和 Q-01 分别增加能先失败后通过的回归测试。
3. 更新 `M1-Frontend-Delivery-Report.md`，逐项给出实现、测试、命令与已知限制；不得把浏览器打印桩描述为真实 PDF 产物验证。
4. 运行冻结契约检查、包级测试、Playwright、`TURBO_FORCE=true pnpm run check`、`git diff --check`，并证明连续两次 E2E 后工作区干净。
5. 提交原子 commits，返回新 HEAD、提交列表、测试计数和禁止目录零改动证明，然后停止等待二审。

