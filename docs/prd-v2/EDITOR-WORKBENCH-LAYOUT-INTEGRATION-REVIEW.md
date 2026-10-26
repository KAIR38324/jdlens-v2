# 编辑工作台结构重构：有限集成复审

日期：2026-10-26。主持与集成裁决：`/root`。

**候选 PASS / REVIEWED。** 用户交回的作者候选为 `28e93941b5a7479256291cfba9d312280f3ba5a6`，基线 `6ba658d1ff1fc12f1670d2b7085da3c4c5403b26`。初审发现一个真实主题色缺陷，主持在独占复审树修复并经同项独立复核关闭；最终可合候选为 `04beb185e5e1bd4ae8489fb7826584229f03ac5c`，clean。合入与普通测试入口的最终状态见文末，未完成的步骤不得由本结论推断为完成。

## 实际范围与保护边界

交付28路径，1242增67删：26个Web源码/测试文件及两份作者文档。主变化是可调编辑/预览分栏、独立滚动和局部平移、母版身份/来源入口、十五模板临时试穿、默认折叠样式栏。正式样式经现有统一模型进入测量、分页与可选择文本PDF；不另建导出器或第二份正文。

已核冻结contracts、生成client、domain、local-data、API、desktop、extension、版本、锁文件零改动。contracts实际tree仍 `6ab133c8cdc3d18eb0d104d7c668d33140abcfbe`（含上批CCR14已接受本地增量）。作者工作树未被主持修改；root仅在自己的 `codex/review-editor-workbench-layout` 树修I01，四文件独立提交。83→84树后仍只有三处原历史dirty，未清理或覆盖。

## 复审与唯一返修

主持审布局、滚动、试穿和写入边界；requesting-code-review技能要求的独立审查由 `editor_style_review` 限定审字体、样式、分页与PDF。初审 **0 Critical / 1 Important / 0 Minor**。

I01：全局标题accent及所有aside标题反白，使“作品辑”选择现有深紫时姓名与底带同色（1:1），并使“架构图谱”等浅色侧栏标题近白（约1.01:1）。真实浏览器及实际矢量PDF均复现，不以测试收集脚本native0冒充颜色通过。

主持只给作品辑深色header和技档清单深色aside标记深色表面；CSS按真实表面反白，浅栏继续用深色accent。持久回归原规则 **4红/1绿**，修后 **5/5绿**，保留深栏正控；两份真实PDF包含姓名和技能。首次修后运行有一次截图等待期间节点被二次分页替换，保留原红；只把测具改为页面截图，颜色/对比度/导出断言未减，第二次全绿。产品修复与回归为 `04beb185`。

独立同项复核五个固定表面及五份实际Letter PDF：作品辑姓名、架构图谱/产品/销售浅栏、技档深栏均可读，实际对比度5.78–13.69:1，PDF颜色逐一与DOM相符、35/35合成事实完整。**I01 CLOSED；有限范围内最终0 C/I/M。** 主持已全文核报告和测具、重算绑定文件SHA，并查看修前/修后原图。停止扩审。

独立原件位于Git外 `C:/Users/KAIR/AppData/Local/Temp/jdlens-editor-style-review/`：

- 初审 `review.md` SHA256 `231e9eeb39e069d91dbe41c9c23bb41180ac087ae751902aa895c14df2c371e9`；原红、四组probe、实际PDF完整保留。
- 同项 `followup/review.md` SHA256 `cec48ca06bded75ba973ab67ede8cf72434c7abca9459b171b4021d003654959`；四源SHA精确绑定clean `04beb185`。

## 主持实际验证

复审树：`C:/Users/KAIR/.codex/worktrees/editor-workbench-layout-review/JDLENS-V2`。以下原件均在该树ignored `temp/editor-host-review/`。

| 验证 | 实际结果与边界 |
|---|---|
| 原作者候选完整根check | native0 / 79.630s；等输入缓存大量复用，不冒称全新测试 |
| 直接Web回归 | 5文件20/20：工作区、资产身份、编辑、派生资产及预览缩放 |
| 主持普通生产Edge四组 | 真实wheel 0→430且左栏/window不动、页底不串滚；活动平移Escape恢复；分栏/样式取消完整存储行零变化；试穿期间修改隐藏栏目再应用保留新栏目状态、旧appearance元数据和正文，撤销只退样式；390px样式关闭焦点返回/零横向溢出。pageerror0 / API调用0 |
| 原生颜色持久回归 | 正常生产构建，5/5绿 / 10.1s，含两份真实PDF；`theme-red.*`、`theme-green.*`、`theme-green2.*`分别保留产品红、截图测具红和最终绿 |
| 最终clean候选完整根check | `04beb185`前后未变，native0 / 222.622s；五阶段10/18/19/11/9通过，缓存9/16/18/11/9；Web79文件733项本轮实跑，其余等输入缓存披露，见`final-candidate-check.*` |
| 源码与独立报告绑定 | `accepted-source-bindings.json`精确绑定28文件，初审十源及跟进四源SHA均已主持核实；禁区零diff |

独立首审额外有限证据：四个默认分页容器与基线对照无阻断/空标题；本地字体真实加载、失败后拒绝静默回退及恢复重试；非默认正式样式无可见纸张时明确拒绝PDF；另一组混排双栏Letter PDF 22/22标记、嵌入常规/粗体。作者另有28/28浏览器及两个长文7页A4/Letter PDF，但不算主持亲自新跑的项目，详原[交付报告](EDITOR-WORKBENCH-LAYOUT-DELIVERY.md)。

## 验收与保留范围

L01–L12在本批有限源码/单测/真实浏览器/实际PDF证据范围内接受；不重新打开已闭RS1/RS2/RS3、DNS或导入审查。不声称任意模板×字体×内容组合、完整系统125%缩放/触控/读屏/物理打印、所有浏览器或原生CU矩阵。字体选项如实只有模板默认及现有本地可嵌入Noto，未提供假字体；无真实AI或个人资料测试。

没有读取用户Key、个人PDF、变更正式profile、推送GitHub、打安装包、上传OSS或发布。普通本地测试更新沿用原独立profile与已审DeepSeek TCP DNS适配，不重新复制或seed资料。发布仍须用户确认。

## 合入与本地测试入口

本地业务merge `8b81dec106b3e1f1162351573f9334d95d2c0d24`。合后28文件逐字相符，禁区零diff；原件主仓ignored `temp/editor-workbench-main-review/merged-source-bindings.json`。main `99ff7ce70a90e7af66e30a2da99bf2c344c140b5` 完整check native0 / 97.917s，五阶段10/18/19/11/9通过（缓存10/17/19/11/9，Web重新生产构建，测试复用精确等输入）。

该普通生产构建已回放9项：wheel/两边缘、分栏/取消/偏好零写、正文真实拖选/复制与局部平移、十五模板试穿/撤销/保存、五表面对比度及两份真实PDF，最终9/9 / 30.2s。首轮6绿/3红为颜色测具在分页替换后读取已脱离DOM节点，`getComputedStyle`空值使RGB解析报错；页面实际预期颜色断言已先通过。主持只修测试为连接节点内原子读取及原5秒轮询，保留所有颜色/4.5:1/正文/PDF断言；不加场景重试/延时或修改产品。补丁另作test提交，lint/typecheck均0。红/绿原件为`browser.*`及`browser2.*`，不冒充首轮全绿。

**最终主线与本地测试入口已闭合。** 精确来源 `088970865f952133a817bdba79aa769c95f021c7`，恢复后完整check native0 / 142.832s；五阶段10/18/19/11/9通过，缓存10/18/18/11/9，Web79文件733项本轮实跑。此前d087685的最后check因中断只有部分日志、没有结束收据，保留为INTERRUPTED，不能算PASS或产品失败。原件`resume-final-check.*`与`final-main-check.log`分别保留；不重开已闭候选或生产浏览器。

产品源码仍与独立接受候选相同；28个候选路径中27个逐字相符，唯一test-only观察修正另有明确绑定（`final-source-bindings.json`）。最终stage --built native0，4911文件/148253637字节/0links。Git外普通快照已切到08897086，11份desktop code逐字等于原TCP DNS入口，5个API模块/guard与原入口及主线编译一致，3份CSS/1份新工作台chunk与当前生产产物匹配。原DNS适配SHA98f33281…、net-safety SHA13355f82…保持。

首次激活helper把“存在表面CSS”误写成“每个CSS块都包含”，3块里仅全局块应包含，因此明确拒绝且保留`activate.log/.exit=1`。主持只纠正该本机验收条件为全体至少一块含规则，保留每份CSS逐hash相等及全部路径/代码/网络检查；`activate2.log/.exit=0`，初稿helper原件仍在Git外。不改产品、重建快照或绕过身份验证。

实际入口已启动并显示：PID46728（后续先核身份）、ready/visible=true、主窗口句柄非零、标题含“本地测试版 · 08897086”、updates=false。同一独立profile继续使用，不重新seed；正式profile289文件/32522805字节、SHA256 `7a789f307d693c382a388b63ab2703b904ec8984f127995753b3028afca4f14e` 前后未变。主仓`temp/editor-workbench-main-review/local-startup.json`、`ACCEPTANCE.json`及Git外`editor-runtime-bindings.json`绑定实际结果。本批本地交付完成，用户可实机验证；未推送、打包、上传或正式发布，旧图文演示未重新拍摄。
