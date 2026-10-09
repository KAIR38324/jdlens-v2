# UX 专项独立集成复审

日期：2026-10-10。裁决：**PASS / REVIEWED / MERGED / LOCAL TRIAL READY；UX持续目标完成**。主持人 `/root` 独立复审；生产/测试作者均已交clean停写。当前结论以末节主线最终验收为准，之前失败和待办为准确的历史检查点。

这轮关闭了六个实际复现的体验问题：加载结构突然变换、总览内容下移、长页导航滚出视口、预览返回丢失上下文、弹窗背景继续滚动，以及减少动效设置下仍持续平滑滚动。保留现有纸/墨/朱砂风格；导航只提供 140ms 透明度反馈，不等待动效完成，不重挂载内容或重播输入。

## 受测身份与职责

| 对象 | 精确身份 | 所有权 |
|---|---|---|
| 原生产 | `11d7c8004a5fe2998804fbded93c77a3a4eb34ea` | 已合入 main 的原始生产基线 |
| 独立测试 | 九项基线 `a1f8985fd6e93581dba557334a2c7c4047596820`，有限脚手架候选 `3b8bd3b131b9e5d961313ecaab338235c40775cf` | ux_behavior_audit，仅自有spec/report及授权旧prepare/rows，未实施生产修复 |
| 最终生产与报告 | `7c6af18ddb59cd0e2c3d7a642ff3b22f46aed9ac`，R4代码 `4da3378b4ae039a498c0ea1d9fc88e1d548936fe` | ux_polish_author，独占 codex/ux-polish |
| 主持人隔离组合 | `731f167ab2aa7c1b05e974d9b3bb9047c438109b`，独立测试R4 `3b8bd3b131b9e5d961313ecaab338235c40775cf` | root，codex/review-ux-polish；精确组合并独立实测 |
| 主线生产合并/受测代码 | `a68ee8cafd62a807b4928e25cfaecbeeb3b79ffe`；测试先合并 `2ec9ef4` | root 独立批准后在 clean main 本地合并 |

作者候选是证据输入，本文的独立验证及 main 验收才作集成结论。未写作者工作树；没有推送、部署、发布或真实 Key/付费模型调用。

## 基线与最终浏览器证据

测试作者原 9 项为 3 通过/6 失败；主持人同一原生产独立重放仍为 3 通过/6 失败，50.529s，0 skip/flaky/errors。正式 spec 的 SHA256 始终为 `B07F1973D280CF5B4E9948843D5631E082428E98B355D1EA79378C7CF1291F0C`。

| 实际问题 | 原生产实测 | 最终 R3 主持人实测 |
|---|---|---|
| 编辑器 loading 突变 | 7 帧两栏后切三栏 | 所有可见加载结构均为三栏 |
| 总览续作区加载下移 | 统计 y128.5→270，下移141.5px | 所有可见统计 y 恒270 |
| 长库导航不可达 | 滚动900后主导航 y−831，辅助底部2902.5超出900 | 主导航 y69，辅助底部812，均在视口 |
| 返回丢筛选/位置 | master→all，滚动2045→0，同卡 y306.5→2351.5 | master 保留，滚动2045→2045，同卡 y306.5→306.5 |
| 弹窗背景滚动 | 实际 wheel700 后1198→1898 | 1198→1198；原键盘/焦点闭环继续通过 |
| 减少动效仍平滑滚动 | 两移动帧40，最终4862，仍差4822 | 首次移动直接4880，后续恒4880 |

最后的正确 `build:e2e` 后，全部原 8 条 RS3 和独立 9 条 UX 均通过，50.942s。该次命令同时含主持人两条临时 probe，整体结果实际为 **17 PASS/2 probe FAIL**，不是19项全绿；trace、JSON、源码均保全于 review 树 `temp/ux-review-r3-first`。

两条 probe 缺少测量前提：headless 默认 `--hide-scrollbars` 使 auto 实际 gap 为0；动效在首个 RAF 前被 reduce 取消，未建立正向动画样本。仅修正主持人自有 probe，保留生产和所有旧断言：移除该浏览器默认隐藏参数，先捕获真实动画帧再切 reduce。单独重放 **2/2 PASS，11.240s，0unexpected/skip/flaky/errors**；源码、trace/JSON 保全于 `temp/ux-review-r3-probes`，SHA256 `440595F50CDAF9E0D61F971801CB01FC83F45DD394CC9317BBA4D1349758443B`，核对复制一致后从 e2e 目录移除，未提交或混入完整正式回归。

独立补证：真实 scrollbar gap15px 的 long/stable、stable/Dialog、auto/Dialog、关闭恢复及短页主体均 x240/width1185，差0px；auto Dialog 真实补 paddingRight15px，关闭恢复空内联样式。搜索/母版/已归档/键盘进入后返回同卡同位置，新导航与刷新均回到默认23条活动简历；无实体、正文或 Key 快照。实采18动效帧含正向透明度动画，全部 transform=none；live reduce 取消与后续导航无动画通过。

已查看最终 desktop 1440×900、tablet1024×900、phone390×844 的真实截图，手机动作按钮横排且全部可达，完整预览与编辑器无页面横溢。纸宽在最终 Workbench 实测恒425.993px；原基线纸宽恒448.992px，未复现可见纸张首绘缺陷，不把源码预防包装为已修 bug。

## 有限返修与最终范围

- 首轮原48条直接回归47通过/1失败：双语第三页右栏18字不满足原>20。主持人原生产同用例独立对照通过，确认本轮引入。
- R1 全RS3+9UX为16/17：双语关闭，但作品辑 Preview4页/PDF3页。R2撤回Preview测量预防后PDF关闭，双语重新失败；均未放行或弱化旧断言。
- 三组授权作者对照：仅恢复Zoomed lifecycle、完整恢复原Zoomed各1绿1红；完整原Zoomed再去全局gutter为2绿。最后限定普通页面 stable gutter、当前 Preview 路径 auto gutter；Dialog依据实际computed值补宽，不以CSS.supports代替实际启用。
- ZoomedSheets 完整恢复原生产，Preview fit/default measurement caller 沿用原实现，不改模板、纯分页算法、PDF engine 或事实内容。对应作者新增SSR两项随范围撤回，补实际auto/stable两项；自有仍9项，全Web仍540项，原测试只读。
- 统一真实 loading/error/retry；桌面sticky导航、主区min-width、手机安全区及工具栏；focus ref和背景计数锁；action-time reduce；仅内存的最多20个history-entry UI状态；按钮内等待提示及保存标签留位。

## 门禁与边界

| 门禁 | 独立候选 | 主线合并后 |
|---|---|---|
| 最终源码/禁区/冻结身份 | 已核：337冻结tree相同；API/共享包/扩展/锁/配置零diff；9UX SHA不变，旧业务断言未改，有限旧spec只修prepare/rows；Zoomed原身份相同 | main所有apps/packages/锁/配置与受测review731f167零diff；合并无冲突 |
| contracts:check | PASS：12 APIs/107 schemas/118 fixtures，2.0.0 breaking baseline不变；串行运行 | PASS，337 tracked文件逐SHA与review相等，different0 |
| TURBO_FORCE=true pnpm run check | 最终731f167独立PASS/exit0；五阶段9/16/16/9/8全部0cached；Web47文件540、API112/契约67、local156/domain196/client28/mock58/ui43/extension77 | 最终7153b14从头串行完整PASS/exit0，五阶段9/16/16/9/8全部0cached，同全部包计数 |
| 专项及原分页/PDF | 最终24项普通PASS/63.396s；helper阴性证据另列不混计 | 完整181项：180普通PASS+原T21a预期失败1，369.016s，0unexpected/skip/flaky/errors |
| 正常 production build | 最终候选独立根门禁正常构建PASS/19页面 | 清除两E2E开关后ebbf44d正常构建PASS/19页面，浏览器产物无测试API地址 |

此前全QA的 T21a 预期失败、ARCH-SSE-01 纵深风险和真实付费厂商、Docker/Linux、人工扩展外部站点、NVDA/VoiceOver等 NOT RUN 继续按原试用验收边界，不升级为公开发布结论。UX专项完成须 main 强制全仓门禁、完整 Chromium 原断言、正常 production build 和清洁交付全部通过。

可复核证据：review 树 `.ux-review-r3-{build,browser,result,check,contract}.log`、`.ux-review-r3-probes-{browser,result}.log` 和上述 temp 目录；原基线为 `temp/ux-review-baseline`，有限返修为 `temp/ux-review-direct`、`temp/ux-review-rs3-baseline`、`temp/ux-review-r1`、`temp/ux-review-r2`。作者有限对照证据见 UX-POLISH-DELIVERY.md 的准确目录。运行日志与构建产物不提交 Git。

主线首次门禁的编排失败单列 `temp/ux-polish-main/check-first.log`：前三阶段成功/0cache，API契约62/67，其余5条中途读不到ConnectionTestRequest，整体exit1，后续构建门禁未执行。root当时误将独立contracts:check与API测试并行；check会先运行generate-contracts.mjs，删除并重写schemas目录，API构造validator现场读取，因此不能与消费者并发。root承担该编排错误，生成结束确认冻结源码无diff后，从头串行重跑完整强制check，不拼接部分结果，不修改生产或旧测试。独立main contracts:check本身已PASS12/107/118/breaking；串行完整门禁及浏览器仍待最终结果。

主线从头串行重跑已完整PASS/exit0，五阶段9/16/16/9/8全部0cached，全部67API契约全绿；原失败记录仍保留，不隐藏或混作产品PASS。`temp/ux-polish-main/check.log`与`contract.log`、`frozen-sha256.json`为原件。正式浏览器清单181项/40文件，正在正确E2E构建后完整重放；不提前记录浏览器或最终正常构建通过。

## 主线首轮完整回归与有限R4

受测main2fe1b8d（生产6e1dbb）完整Chromium已完成，40文件181项：178普通PASS、原T21a预期失败1、unexpected2，0skip/flaky/errors[]，406.420s/exit1。完整原件保存在`temp/ux-polish-main/full-first`；四份本轮生成的tracked M4 perf/截图保全后已精确restore，main clean。

T14旧URL导入失败准确为`full-qa-real-import-url.spec.ts:156`读取jds的native IndexedDB NotFoundError；先前secrets已[]、真实URL抓取200且确认UI可见。trace与源码表明prepare跳离总览前未等业务库初始化，原检查helper直接indexedDB.open可能先创建空v1库。有限测试修复只可等待真实统计/只读schema-store就绪且中止新库创建，所有业务、HTTP403、无Key/无AI、正文/条数及原9UX SHA不变；仍需root独立实证，不把missing-store当空数组成功。

原`m3-perf`双页PDF warm P95为285ms，原门槛250ms；十二样本415/270/249/282/246/252/246/251/285/251/249/283。计时开始于Dialog footer click之前；整面板160ms/4px入场移动可能增加点击几何稳定等待。生产R4候选7c6af18、代码4da3378仅CSS2+/1−改Dialog为纯透明度反馈，保留Toast局部位移及焦点/锁/业务；没有改PDF算法、模板、旧测试或门槛。root已读精确diff，作者Web540/lint/type/正常build通过只作证据输入，改后性能与最终门禁待独立验证。DOM P95 12.3ms/1000投递34.1ms已达原预算，其余9UX、8RS3、T19/T28及真实API/备份核心流程均通过。

R4须clean候选精确复审、正确E2E构建有限重放、独立强制0cache及契约串行门禁，通过后分别合入main，再主线完整门禁/181项/正常构建/clean交付；不得移用R3门禁宣称新代码目标完成。

## R4 独立裁决

生产clean候选`7c6af18ddb59cd0e2c3d7a642ff3b22f46aed9ac`（代码4da3378）与测试clean候选`3b8bd3b131b9e5d961313ecaab338235c40775cf`，由root审读完整增量后在独占review树组合为`731f167ab2aa7c1b05e974d9b3bb9047c438109b`。增量严格限定globals.css、旧spec的prepare/rows及两作者自有报告；旧spec其余全部内容经换行归一逐字相等，所有五个业务test body未改，原9UX SHA不变，337冻结tree与11d7c800相同，API/共享包/扩展/锁/配置零diff。

root串行contracts:check PASS；在精确731f167上完整TURBO_FORCE=true pnpm run check exit0，五阶段9/16/16/9/8全部0cached，Web47文件540、API112/契约67及全部其他包通过。正确build:e2e exit0后，4文件24项全部普通PASS，63.396s，0unexpected/skip/flaky/errors[]：原5条真实文件/URL导入、原2条DOM/PDF性能、原8条RS3及9条独立UX。原T14完整成功，原PDF预算P95 **76ms≤250**（十二样本174/50/76/56/48/52/49/52/66/66/67/64），DOM P95 12.4ms≤100；十五模板、A4/Letter、双语续栏、作品辑及Preview/PDF页数/事实一致全部通过。没有改变预算、业务断言、skip或timeout。

root另从candidate TypeScript AST提取真实rows函数并固定spec SHA `76FCCE18B871BF93C6907126856827E802738A26427E0B96CAF7529671640699`，在实际Chromium隔离合成origin独立验证缺库失败且未创建、缺表失败/现有记录原样、inventory/open之间删除传播AbortError且未重建，exit0。仅为helper阴性证据，正式suite计数为0；不混入24或181。首轮root probe匹配custom错误消息失败，实际非runner错误只有Received state；源码/log原件保全后只修自有错误文字匹配，生产和原断言未动。

原件统一保存在review树`temp/ux-review-r4`，包括check/contract/e2e-build/browser/result、readonly-inspection-result及首轮probe源码/log。测试结束review731f167 clean/diffcheck0，旧9UX SHA及冻结/禁区再次核验不变。root独立裁决两有限候选 **PASS / REVIEWED / 可本地合并**；原主线181项首轮失败证据继续保留，最终main完整检查、浏览器和正常构建仍待，goal仍ACTIVE。

独立裁决16daab6提交后，root重新核main/两作者clean exact HEAD，分别本地合入测试`2ec9ef4`、生产`a68ee8cafd62a807b4928e25cfaecbeeb3b79ffe`，无冲突、合后clean；main apps/packages/锁/配置与受测review731f167零diff，first-parent生产增量只CSS及自有报告。候选状态PASS / REVIEWED / MERGED，主线最终门禁仍待；本次主线证据独立保存在`temp/ux-polish-main/r4`。

R4主线`7153b14802ab37fe03d61091e8c72b87ae4b67bf`（生产a68ee8c）串行contracts:check及完整TURBO_FORCE根check已exit0，五阶段9/16/16/9/8全部0cached，Web540/API112/契约67及全部包通过。337冻结tracked文件逐SHA与独立受测review731f167相同/different0，apps/packages/锁/配置零diff；原件check.log/contract.log/frozen-sha256.json保全于主线r4目录。正在正确build:e2e，随后完整181项及最后正常构建仍待，不提前裁决goal完成。

## 主线最终验收与停止

正确build:e2e exit0后，主线eae073d/生产a68ee8c完整 Chromium 40文件181项已exit0，369.016s：**180普通PASS + 原T21a预期失败1**，unexpected0/skip0/flaky0/errors[]。逐test JSON核验为passed/passed/expected180、failed/failed/expected1；原预期失败准确为pre-uat-workflow-interview的T21a Web trust-boundary probe，不能计普通PASS。T19历史快照、T28清空确认、T14全URL抓取/403/粘贴降级及其余全流程通过。主线DOM P95 15.4ms≤100，PDF warm P95 68ms≤250（样本176/68/63/50/49/49/51/50/49/51/49/52），1000投递34.1ms≤200。

完整result.json/browser.log/test-results及四份生成的M4 perf/PNG保全于主线r4目录，逐SHA核对拷贝后仅restore四份本轮生成的tracked文件；未复原历史dirty或修改测试断言。随后清除两NEXT_PUBLIC E2E变量，主线ebbf44d正常pnpm --filter @jdlens/web run build exit0、19/19页；normal-build.log保全，编译浏览器资源查无4010测试API地址。3100/4010/3103/4012检查无Listen；没有虚报长期试用服务已启动。

受测应用、测试、配置及锁文件在候选731f167、主线a68ee8c和后续文档HEAD一致，337冻结文件不变、9UX SHA不变。独立视觉及主线三视口/键盘/axe/减少动效证据齐全。原QA的T21a/ARCH-SSE-01和NOT RUN试用边界继续保留，没有推送/部署/发布/真实Key或付费调用。当前裁决 **PASS / REVIEWED / MERGED / LOCAL TRIAL READY，专项目标完成**；停止本轮检查，不再扩展已关闭审查。面向产品经理的结果见[中文试用验收](UX-POLISH-TRIAL-ACCEPTANCE.md)。
