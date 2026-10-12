# CCR-13 有限兼容测试装置交付

2026-10-12。作者 `/root/qa_compatibility_fixture_repair`。状态：**测试修正候选 / STOP；7 项真实 PDF 页数问题 OPEN，交由独立生产作者处理**。本文不作集成 PASS、合并或试用放行裁决。

- 唯一树：`C:/Users/KAIR/.codex/worktrees/qa-preview-fixtures/JDLENS-V2`。
- 唯一分支：`codex/qa-preview-fixtures`；精确起点 `deaf4df78fcf8be23f4d6b7bcec8c77bea70898b`。
- 测试提交：`ac4fedb2f56a590207ebd81b514078e25b2bd569`（兼容种子/备份/稳定前置）、`699fb771884d4b0898f87976ea6836d5c2dfc797`（恢复完整纸张截图）、`1ee539dfc2bc1461a9502cb1bbcff3c9adbafbb5`（经主持者明确批准的密度种子校准）。
- 最终受测源码 HEAD：`1ee539dfc2bc1461a9502cb1bbcff3c9adbafbb5`；本文单独 Conventional 文档提交。
- 对起点仅八个授权 spec 加本文有 tracked diff。生产 Web/API、packages、冻结合同、生成物、其他旧测试/helper、锁、配置和主持记录零 diff。没有 merge/push/deploy，没有 goal 操作，没有读取旧 JDLENS 实现。

## 1. 输入和有限修正

完整读取 AGENTS、PRD、前端 TRD、M0 冻结报告、批准 CCR-13、主仓主持手册/运营状态和正式兼容修正提示词；核对起点 branch/HEAD/clean。主仓原 17 个登记失败的 error-context/trace 和 browser.log 为输入证据，索引与 SHA 在 `temp/ccr13-qa-compatibility/original-main-failure-index.json`。原主线 JSON 已被 root 的 gate receipt 覆盖，不在本交付中重建或伪造其统计。

| 文件 | 最终变化 | 保留的验收 |
| --- | --- | --- |
| `m2-templates.spec.ts` | 原 `legacy-work-1`/`legacy-edu-1` 改为稳定 UUID v4 | 六旧 ID 映射、只读预览、内容、存储旧值不静默改写、无横向溢出 |
| `m3-export.spec.ts` | 4200 字超页种子改为合法 3990 字 | disabled/status/dialog=0 的不可绕过阻断 |
| `m3-visual.spec.ts` | 长经历 itemId 合法 UUID；阻断 bullet 3990 字 | 十五模板/四语料、纸张、视口、灰度和导出截图矩阵 |
| `rs3-templates.spec.ts` | 既有 entry helper 用独立编号生成合法 UUID，不改正文和条目数 | 全部几何/双栏/网格/正文守恒/PDF 页数与首尾事实断言；真实 PDF 红保留 |
| `rs1-paper.spec.ts` | 合法 3990 字及 3851 字超页种子；对登记页数/密度观察增加 fonts.ready 与纸张稳定前置；仅按 §3 的明确批准校准两密度种子 | 页数、物理尺寸、几何、跨页、所有原预算、原 compact/standard 硬断言、3000ms 稳定和导出启用；原 15 条守恒保留为负控 |
| `full-qa-graph-roundtrip.spec.ts` | 按 manifest.schemaVersion 使用正式 versioned validator；在原十集合读取/校验上补原生 customResumes；精确 ZIP 文件/集合闭集、每集合 count/hash、包 checksum | 全图、所有关系、inspect/cancel 全 stores 零写、隔离 context 恢复/刷新、Key/task 排除、键盘/axe |
| `full-qa-offline-restore.spec.ts` | 同上补新集合和全图精确比较；当前导出明确 2.1；late quota 的清空集合断言增加 customResumes | 真 SW、离线零网络/零队列、缺依赖且真重算 hash/checksum、native late event quota、全 stores 原字节回滚/刷新 |
| `resume-assembly-presentation.spec.ts` | 真实字体/DOM 稳定后仍使用原完整 element screenshot | 原 PDF header、页数、MediaBox、60 事实、中英姓名、无溢出与截图断言；未改任何 PDF 预期 |

实体种子仍标记原 2.0.0，未伪造升级；正式预览 schema guard 没有改动。3990/3851 字输入在真实浏览器仍触发整页溢出阻断。备份格式 2.1 与旧实体 2.0 分离；原 AS-16 的 native V1、真 2.0 ZIP、原始 checksum/hash 测试及 frozen fixtures 均字节未改，本轮未额外重跑这些 readonly 测试。

## 2. 检查与首红保全

全部自有证据在 git-ignored `temp/ccr13-qa-compatibility/`。Playwright 原始输出固定为 `e2e-report.json`；gate 元数据单独 `*-gate-meta.json`，没有覆盖原始 JSON。测试使用既有 config：1 worker、retry 0、default 60000ms，所有原 case 预算与总数不变。未加 skip/retry，未扩大完整 245 或全仓深审。

| 检查 | 实际结果 |
| --- | --- |
| `pnpm install --offline --frozen-lockfile` | native 0；37.5s；`install-first.log/.exit` |
| 必要 contract-client/domain/local-data/ui build | 串行 native 0；10.848/2.190/2.949/1.169s；生成 tracked 字节保持 |
| `build:e2e` | native 0；78.267s；显式 API `http://127.0.0.1:4010` 与 mock flag `1`；child 及实际 client bundle 证据在 `prepare-first/` |
| 首八规格，受测 `ac4fedb` | **76：67 passed + 9 unexpected；native 1，351.932961s**；0 skipped/flaky/errors，1 worker/retry0；保留首完整 JSON/PDF/trace/context |
| 完整截图直接回归，受测 `699fb77` | 原 AS-18 stack-ledger A4 **1/1 passed，native 0，17.826802s**；全部真实 PDF/60 事实和完整 728×1030 图；已实际读图 |
| 经批准校准后的原两密度 case，受测 `1ee539d` | **2/2 passed，native 0，26.2967057s**；原 compact、standard、3000ms、导出及15/13/12正文检查均执行 |
| 最终 Web lint/typecheck/test/normal build，精确 `1ee539d` | 全部 native 0；6.4755308/5.9135536/46.6620146/72.4527689s；**59 files / 621 tests**，normal 20 routes；HEAD 稳定、clean、diff-check 0 |

最终普通构建和单元环境用真正 `Remove-Item Env:` 清除两 E2E public flags，Node child 明确检查二者不存在。Web 无单独 `test:contract` 脚本；本次未新建命令或改配置，正式版本 validator/负控证明另列。全仓 contracts/check、最终 actual-main 245 由主持者统一运行，不将本轮有限结果冒称该门禁通过。

首八规格按文件结果：graph 3/3、offline 2/2、m2 6/6、m3-export 5/5、m3-visual 4/4、AS presentation 27 passed/6 failed、rs1 13 passed/2 failed、rs3 7 passed/1 failed。逐 case 结果在 `case-results.json`。截图1例及密度2例是直接回归，不能叠加成另一次完整 76 全绿。最终整体八规格未重复运行，7 PDF 首红仍开放。

自有装置首失败均保留，不作为产品失败或成功：`fixture-proof-first` cwd 错误 native1；`prepare-first/web-test` 带入 E2E flags，旧“无env同源”断言620 pass/1 fail native1，随后清环境单元621/621 native0；首区域 clip 图受 viewport 裁剪，保留后恢复完整 element 图；`density-calibrated` grep 中管道被 Windows 当命令分隔 native255，未执行测试/无 JSON，改自有 ignored grep 为字符类后的同两 case 通过。手动诊断启动的内联清 Env 命令曾被自动执行政策拒绝，未产生 native 运行；后续直接启动本人已构建服务完成诊断。

## 3. 密度前置的独立测量与明确批准

两原输入正式 2.0 Schema 合法，字体/纸张稳定后仍红。按主持者追加指示，仅独立 ignored、合成隔离 context 读取真实 DOM 几何和 React layout hook（不调用 setter/onLayout）；记录100ms轨迹及每页条目分布，手动 standard 仅用于隔离原因，不改持久 presentation。

| 原/追加输入 | 标准密度精确末页 fill | 自动最终 | 结论输入 |
| --- | --- | --- | --- |
| 原15条 | .2841012720724907，3页 | relaxed，3页，末页 .6262684002863795 | 已非高区；保留原首 compact→relaxed 红 |
| 原13条 | .9500932998373606，2页 | compact，2页，末页 .7210466476490683 | 已非死区；保留原首 standard→compact 红 |
| 唯一追加12条 | .8168948942843866，2页 | standard，2页，同 fill | 严格在 (.72,.92) 内 |

原件 `density-diagnostic.json` 受测 ac4；`density-12-diagnostic.json` 受测699；hook 匹配可见 density/pageCount，DOM 估值另标 `visibleFillEstimate`。主持者独立读取证据后明确裁决为旧夹具边界失效，批准高区13、死区12；原算法/阈值不改。高区同一 case 先验证原15条确为 relaxed 且15条全文逐条存在，再真实离开预览、seed13、重新挂载初始 auto 验证 compact 和13条守恒；死区保持原 standard/3000ms/export enabled，并增加12条守恒。没有把原 compact/standard 预期换成首失败实际值。

`fixture-schema-proof-final.json` 的 sourceHashes 是 **ac4 的受测源码证据**，不能当作1ee字节证明。`fixture-schema-proof-calibrated.json` 单列最终1ee源码：13组合法输入（包括原10/15/13和批准12）通过正式版本校验，4200字、5171字、非法UUID三独立深拷贝负控全部拒绝。

最终 AST 比对 `assertion-preservation-final.json` 按原调用逐项记录：m2 35→35、m3-export 22→22、m3-visual 5→5、rs1 43→47、rs3 61→61、graph 77→88、offline 69→74、AS presentation 28→29；全部原 setTimeout 调用恒等。T27 原 clear 数组表达式被增加 customResumes 的更严格表达式替代；密度前置/种子/循环/注释有上述批准的变化，不能宣称所有旧测试文本或字符串零变化。AST 证明是源审辅助，不代替原 diff 和真实执行。

## 4. 7项真实 PDF 页数问题仍 OPEN

字体/纸张稳定前置揭示以下原硬断言失败，不将之改为 PDF/DOM任一当前值。仅提供有限生产问题候选及隔离证据，由主持者和另一个生产作者裁决/修复。

| 场景 | 首稳定自动预览 / 真实 PDF | 独立手动标准预览 | 状态 |
| --- | --- | --- | --- |
| AS18 lead-vista Letter | 4 / 3 | 3 | OPEN |
| AS18 product-case Letter | 5 / 4 | 4 | OPEN |
| AS18 sales-compass Letter | 5 / 4 | 4 | OPEN |
| AS18 scholar-record A4 | 4 / 3 | 3 | OPEN |
| AS18 global-english A4 | 4 / 3 | 3 | OPEN |
| AS18 bilingual-twin Letter | 5 / 4 | 4 | OPEN |
| RS3 portfolio-folio A4 | 4 / 3 | 4 | OPEN，标准密度仍差 |

AS六项 default 为 relaxed；standard 的页数与首 PDF相等，构成密度传递的隔离证据。portfolio 即使 standard 仍差，不能以密度切换宣布关闭。实际生产只读源码显示 PreviewClient 向 PDF 传 model/accent，没有传已解析预览密度；该观察是定位输入，不是作者自行修复/裁决。

原 RS1 A01 10条工程模板打印/PDF页数一致在字体稳定后原断言通过，未改其输入/geometry/PDF路径。AS六个红 case 的 MediaBox、60事实和截图位于首页数硬断言之后，**NOT REACHED**；其真实PDF已生成并保全，不能冒称后续全部事实断言通过。RS3红位于portfolio页数，后续首尾事实/卡片位置断言同样 NOT REACHED。

## 5. 证据身份与停止范围

- 首76 raw JSON SHA-256：`c78696c256de77960538a87a05f3019337245eec930eb5a90f39e6b27a8420a8`；raw browser log：`e59c72068a9f627e6a9008b1e44e0665a53b43765448605aac9b73407944a313`。
- 最终四gate日志 SHA：lint `a5fbc17d5c7c57163fa3a948da156ae2154b068991e1838b33f0d131918ae896`；typecheck `c12c97ea73419258fd12f4f572e7a8da0342401b744618e5deaa021af627e6c0`；test `59078e4aef5b80e03bf6687d3ea99003756c603bd3a01090731e4567e6e0adc0`；normal build `ddcdcedf23bd66899f9373e7005732ba0fff6a538a4b0733b1a0866cfcd9aadc`。
- 每次服务 owner/CIM/创建时间和本人正常 Ctrl-C 释放原件保全；最后3100/4010无 listener，完成后正式归还主持者。未停止未知或其他作者服务。
- 本轮所有 evidence/helper 仅 ignored；源内必需稳定等待和新集合读取随八 spec 一起提交，没有依赖未提交生产 helper。证据 manifest 与最终边界/HEAD/clean receipt 由作者保存供主持者独立核验。
- NOT RUN：完整最终八规格/245/actual-main门禁、生产作者修复后的7PDF回归、真实付费厂商、Docker/Linux、人工打印/屏幕阅读器、部署/Release/远端push；不以本轮候选暗示这些已完成。

作者停止在测试与报告候选；不改生产，不关闭7PDF，不重复深审，不自行合并或启动下一阶段。
