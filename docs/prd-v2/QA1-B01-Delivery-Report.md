# QA1-B01 投递表详情箭头点击目标修复候选

日期：2026-10-09。状态：**CANDIDATE，等待集成负责人独立复审**。本报告不裁决 PASS / REVIEWED，不宣称全项目试用门槛完成。

## 所有权与基线

- 独占工作树：`C:/Users/KAIR/Desktop/JDLENS-V2-qa1-b01`。
- 独占分支：`codex/qa1-b01-target-size`。
- 主持人指定基线：`1f4d51567d6ca39ebd7e5c3c44dcc7f1ec28f584`（包含独立原图谱测试）；不冒充后续 main 的最新状态。
- 本轮生产和所有门禁实际运行 HEAD：`99028b2ff609ccb64d64b4eb153b2a445a241730`，提交 `fix(web): enlarge application detail arrow target`。最终另有本报告文档提交，其 HEAD 随候选交付给主持人。
- 修复作者不是原图谱红测作者。已阅读 AGENTS、PRD F10/F14/NFR04、Frontend TRD、冻结报告及 `FULL-QA-GRAPH-ROUNDTRIP-EVIDENCE.md`。PRD / 冻结契约边界保持原样。

## 缺陷与最小改动

原测试作者两次有效运行记录投递表 `button[aria-label="打开详情：图谱合成公司"]` 的实际点击框为 14×20 px，安全邻距直径 22 px，小于 WCAG 2.2 AA target-size 规则的 24 px。主持人独立组合树复现同一违规；完整图谱数据、键盘及 T12 硬断言已通过。按主持人指派，登记为 B 类非核心可访问性修复。

仅修改 `apps/web/app/app/applications/_components/ApplicationTableView.tsx:477` 的详情箭头按钮 className：添加 `inline-flex h-6 w-6 items-center justify-center` 明确 24×24 px 点击目标，以及圆角和 `focus-visible` 的 2 px 外轮廓、2 px 间隔。保留 `shrink-0`、既有文字颜色及 hover 颜色。没有修改 onClick、aria-label、原生 button 键盘行为、箭头内容、行内编辑代码、表格宽度或布局逻辑。生产 diff 为一个文件的一行替换（1 insertion / 1 deletion）。

未新增只验证 CSS 类名的镜像测试：原独立图谱测试已经完整运行 axe、记录真实 boundingBox，并执行真实键盘、备份恢复和数据硬断言；既有投递管理测试直接回归行内编辑及四视图行为。原测试、原报告、axe 规则、timeout、retries 和断言完全未改，无 skip / expected-fail / 规则排除。

## 实际执行结果

以下均在本树的上述生产 HEAD 执行。依赖由主持人创建树时完成 `pnpm install --frozen-lockfile --offline`（exit 0）；作者未改依赖或锁文件。

| 命令（根目录） | 结果 |
|---|---|
| `pnpm run contracts:check` | exit 0；冻结版本 2.0.0、12 APIs、107 schemas、118 fixtures，breaking check 通过 |
| `$env:TURBO_FORCE='true'; pnpm run check` | exit 0；lint 9/9、typecheck 16/16、test 16/16、test:contract 9/9、build 8/8；五阶段均 **0 cached**。运行后移除本命令设置的 TURBO_FORCE |
| 上述 root check 中的 Web lint/typecheck/test/build | 全部 exit 0；单测 42 文件、512/512；正式 Next 构建通过 |
| 上述 root check 中的 API test / test:contract | 112/112 / 67/67，exit 0；用于报告真实全仓门禁，不将后端结果当本 CSS 修复的专属新增覆盖 |
| `pnpm --filter @jdlens/web run build:e2e` | exit 0；在正式构建之后重新产生浏览器专用构建 |
| `pnpm --filter @jdlens/web run test:e2e -- e2e/full-qa-graph-roundtrip.spec.ts e2e/m4-applications.spec.ts --trace on` | Chromium **11/11**（原 graph 3 + 原 applications 8），30.6 s，exit 0；1 worker、retries 0，原配置 timeout 不变 |
| `git diff --exit-code <base> -- apps/api packages pnpm-lock.yaml apps/web/e2e docs/prd-v2/INTEGRATION-STATE.md` | exit 0，无禁区或原测试改动 |
| `git diff --check` | exit 0 |

浏览器执行前清空 HTTP_PROXY / HTTPS_PROXY / ALL_PROXY，设置 CI=true 和 NO_PROXY/no_proxy=`127.0.0.1,localhost`。3100/4010 由主持人明确授予独占时段；Playwright 使用专用 Web build 与冻结 fixture mock server。本组没有启动真实 Provider、调用真实外部服务、启动 port0 API 或使用真实 Key。

既有非阻断 warning 仍存在：Turbo 导出 standalone 缓存时 Windows 长链接名（picocolors）warning、单测中的 jsdom/Node localStorage/PDF 标准字体 warning，以及浏览器启动的 FORCE_COLOR / standalone 启动提示。实际五阶段、构建和浏览器退出码均为 0；未用生产改动掩盖这些提示。基线依赖安全更新由主持人独立任务管理，本候选不宣称安全试用通过。

## 原测试附件只读核对

本轮成功运行开启 trace，忽略产物为：
`apps/web/test-results/full-qa-graph-roundtrip-T2-15a9a-ionship-restore-without-Key-chromium/trace.zip`。已用 .NET ZipFile 直接只读解码 trace 附件，未提交 trace / cache / build 输出。

- `applications-axe.json`，资源 `26779c4aadb9722c1ce10feecb30c701c43585a8`：viewport 1280×720；detailButton `x=213, y=353, width=24, height=24`；完整 WCAG A/AA 扫描 `violations=[]`，原 target-size 红转绿。
- `interview-axe.json`，资源 `f1184f75aab4398dd534349de95314de46c2a18d`：`violations=[]`。
- `graph-restore-completed.json`，资源 `0f0b0719135c908a17589daf5777a3e17fdec820`：母版、版本、JD、投递、事件、题目、session、intro 各 1，viewConfigs 1、activities 0；隔离 context、检查/取消零写、精确恢复与刷新、关系有效、源合成 Key 保留、逐 ZIP entry 排除 Key/task、恢复后投递/题库可读、键盘投递与导出均 true；目标 task/secret 计数均 0。附件来自原硬断言完成之后。

原 graph 三项覆盖母版依赖预览/取消/级联/undo、版本解绑快照/刷新/undo、键盘新增与 ZIP 到新隔离 context 恢复；原 applications 八项覆盖共享四视图、看板拖拽/键盘、行内状态编辑、CAS 拒绝覆盖、自定义字段、统计口径与提醒详情。这些断言全部原样执行。

## 释放与交付边界

浏览器结束后 `Get-NetTCPConnection -State Listen` 对 3100/4010 无结果；按本树命令行过滤 node/Chrome 进程无结果。已通知主持人释放时段。

只交付上述生产文件和本报告。没有修改 API、contracts/shared、原测试、依赖/锁、主线状态或其他工作树；没有 merge、push、部署或发布。未声称人工读屏、其他浏览器、完整手工触控或最终 main 试用门槛完成。报告提交后本树保持 clean 并停止写入，待主持人独立复审、阴性回归与主线裁决。
