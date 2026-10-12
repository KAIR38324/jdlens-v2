# CCR-13 可见预览 PDF warm 导出性能有限修复交付

2026-10-12，作者 `/root/pdf_performance_repair`。状态：**CANDIDATE / WAITING FOR INDEPENDENT REVIEW / CLEAN STOP**。本报告不作集成 PASS 裁决，不合主线、不 push。

独占工作树 `C:/Users/KAIR/.codex/worktrees/preview-pdf-performance/JDLENS-V2`、分支 `codex/preview-pdf-performance`；实际 clean 起点 `b5f472f477fc9c888119d077b0bb675c3a732e95`。生产与自有单测原子提交 `20444d82620b41a8eea6b462575131a6ad3f4423`，仅改 `apps/web/app/app/_lib/pdf/preview-layout.ts` 和新增 `apps/web/app/__tests__/preview-pdf-performance.test.ts`。本报告单独提交。

## 根因与有限实现

原 `capturePreviewPdfLayout` 每次重新建立局部计时器，即使同一可见 stage 完全不变，也反复全文读取并重新等待至少 600ms。自有受控 DOM/fake-clock 原生退出 1，warm 捕获期望零等待却得到 600ms。真实正常构建的原 `m3-perf` 同样退出 1，warm P95=973ms，超过原 250ms 硬预算。

修复仅将已完成的稳定证明按 stage 存入 WeakMap。证明包含当前模型签名、实际矢量布局签名、DOM mutation revision、字体集合/face 身份与描述、ready Promise 和字体 loading 事件 revision；不缓存 PDF、bytes 或旧布局对象。MutationObserver 回调不持有 stage，WeakMap 不全局保留卸载 DOM。每次导出仍完整读取当前文字/geometry/visibility/物理尺寸/越界，前后核 `isCurrent`，只在相同布局且证明未失效时省去重复 600ms。同步 mutation records 在复用前排空；内容/DOM/模板/密度/字体变化重启稳定窗口，隐藏/越界/旧身份直接拒绝。受控 `stableMs=0` 不能形成默认生产 600ms 的证明。

原 `export.ts` 的字体资产加载后当前身份与完整可见几何再次校验保持原字节。首次及改变后的默认 600ms 稳定窗口、两个 5s 上限、旧纯模型 API、所有隐藏/越界/迟到守卫保持。

## 原始真实 UI 红 → 绿

正常 Next 构建，独占 3114，fresh Chromium、合成业务库，不需 API/Mock。两个正式 E2E 环境项实际均不存在，normal build ID `ZG6wz46i2X1UaO7y1DWB5`。ignored 独立 Playwright 装置仅变服务端口和证据位置，1 worker、retry 0、默认 60000ms；原 spec 自带的专有超时原样保留。原 `m3-perf.spec.ts` 和任何旧测试、预算、skip 均零改动。

| 受测源 | 原 12 个真实 PDF UI 样本（ms） | 去首次后 warm P95 | 原生码 |
| --- | --- | ---: | ---: |
| clean 基线 b5f472f | 1236,966,973,964,955,953,945,972,967,942,963,944 | 973 | 1 |
| 20444d8 正常构建 | 1205,103,106,110,119,104,89,102,102,91,85,108 | 119 | 0 |

同次原 DOM 预览用例 P95=12.1ms，保留原 <=100ms 硬断言；PDF 保留 <=250ms 硬断言。原七项直接 PDF 回归一起通过：lead-vista Letter、product-case Letter、sales-compass Letter、scholar-record A4、global-english A4、bilingual-twin Letter，以及 RS3 同衡/作品辑多页真实 PDF 用例。原页数、60 个中英事实、首尾文字、MediaBox、双栏坐标、两卡同 Y 和矢量边框断言全部原样执行。该次 **9/9、53.874293s、native 0、unexpected/skipped/flaky 均 0**。

另一个真实 UI 负控 **1/1、native 0**：首次和 warm PDF 文字相等；随后直接改变当前可见正文，下一次确认导出重新等待 **834ms**，真实新 PDF 含 `Fresh visible fact 42` 且与原文字不同；继续物理隐藏当前纸页后错误留在 Dialog、**零下载**，IndexedDB 母版所有行逐字段保持。此证据证明 warm 快径不会复用旧文字或绕过隐藏守卫。没有把该独立执行与九项回归混称同一次运行。

## 单测与 Web gate

新增 8 项真实生产函数受控几何单测：warm 免重复等待但 fresh 读取/新布局对象、改文新事实、修改后恢复仍失效、隐藏后恢复重新稳定、旧身份/新越界拒绝、字体 loading/face 替换失效、模型/模板/密度改变、零等待装置不能冒充生产证明。初始 6 项里 2 个 warm 前置断言明确 red，4 个既有守卫通过；最终 8 项全部 green。受控 DOM/fake-clock 不冒称浏览器性能证据。

| gate | 原生码 | 结果与身份 |
| --- | ---: | --- |
| Web lint | 0 | 最终 20444d8，`candidate-lint.log` |
| Web typecheck | 0 | 最终 20444d8，`candidate-typecheck.log` |
| Web test | 0 | 62 files / 635 tests，39.28s；原子提交前执行，受测两份 TS 原字节随后提交为 20444d8 |
| 最终直接 PDF unit | 0 | 精确 20444d8，4 files / 28 tests = 新 8 + 原 snapshot/lifecycle 6 + 原 PDF 14 |
| Web normal build | 0 | 精确 20444d8，20 静态页；原 build/config 未改 |

既有测试输出中的未知 ats-minimal 回退与 Node localstorage 提示保留，不伪称无警告。Web 包没有独立 `test:contract` script。本次主线 primary 无缓存全仓/contract check/完整 245 由 root 执行，本作者 NOT RUN。

## 边界、原件与停止

相对基线只含上面两份 TS 与本报告。原七 PDF / m3-perf / 其他旧测试、模板、PaginatedPaper/ZoomedSheets、分页/密度算法、fonts/writer/engine、PreviewClient/export.ts、路由/config、锁、全部 packages/API 与已接受主持记录均零 diff。冻结 contracts tree 保持 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`，`git diff --check` 无输出。

ignored `temp/preview-pdf-performance/` 保留原 unit-red、baseline normal build、真实 browser-red 的原 JSON/error-context/trace、最终四 gate、两次 browser JSON/PDF/PNG、自有负控源与装置、身份/native/SHA receipt。首装置因继承代理将无 listener 的 3114 readiness 误判为已占用，native 1、零执行案例，首日志保全；只对自身 child 环境清代理后原同断言实际 red。真实 red 的 JSON/trace 后续未覆盖，green-core/green-negative 各独立目录。

所有本作者 Playwright 自有 3114 服务随执行正常清理，最终现场无 3114/4015 listener；未占用或停止 root 3100/4010、未杀未知进程。工作树最终 clean STOP，等待 root 独立有限复审；无合并、push、部署或继续开放审计。
