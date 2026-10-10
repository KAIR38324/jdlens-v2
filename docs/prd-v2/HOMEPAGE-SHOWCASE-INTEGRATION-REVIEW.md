# 首页入口与简历展示独立集成复审

日期：2026-10-10。负责人：`/root`。当前状态：**PASS / REVIEWED / MERGED / LOCAL TRIAL READY，本次首页事项 COMPLETE**。原全项目 QA / UX goal 保持 COMPLETE，本报告只覆盖新首页事项。

## 身份、职责与范围

- 起点 main `5902e14f5826fc306ab02003505f60b1bc8db7c1`。
- 作者专属 `homepage-showcase` / `codex/homepage-showcase`，最终候选 `fa4e7dd89049b96513a8ed381770b7fe1c18ca9b`，生产 `b038174eed2d0feb2daebb961942a3305292c729`，clean / 全部停写；报告只为证据输入。
- root 专属 `homepage-review` / `codex/review-homepage-showcase`，最终受测组合 `a044a58b11a758b0f70f8c6d210bda1ab97ee2e5`；root 编写临时独立 probe，不实施样例生产修复，独立决定合并与主线验收。
- 精确源审为八个生产文件及作者报告。只涉及首页、首页专用样式/展示组件/虚构样例、工作台首页入口及直接手机高度补偿、隐私原则一句、启动脚本两处 URL/文字。API、packages、冻结契约、锁/配置、持久化/AI、共享模板/渲染/分页/PDF、旧测试/预算/预期失败、globals 未改。
- 所有 17 工作树实时 HEAD/status 已恢复核验，三个历史 dirty 保留。两个新树独立分支，无共同作者写入；固定浏览器端口 root 串行所有权；无 push、部署或发布。

## 已登记问题与有限收口

原首页六项工程检查均通过，但实际 1440 全页图的简历从约 y787 才开始，展示小且空白多；因此没有把原工程绿等同本次视觉达标。原工作台手机没有首页文字入口，启动脚本两条就绪路径均打开设置页。

root 精确源审发现首个候选 `.home-hero h1` 同时命中真实纸张姓名。作者仅收紧三处到 `.home-hero-copy > h1`；手机编辑壳补偿保留原 `--mobile-nav-height` 安全区变量，桌面/print 原高度不变。

首轮候选浏览器 **31 PASS / 2 FAIL**，84.209s：原 29 全绿，另两 dirty / 续作及壳高度 probe 全绿；两个首页 probe 在密度 `>0.6` 处提前失败（桌面 0.585769 / 手机 0.591036），后续全文/FAQ/库阴性断言尚未执行。原件保全于 review `temp/homepage-review/first`，没有弱化断言。root 实际看图要求只补充有用的工作/项目方法及语言能力；作者最终只在样例增加十行。首轮可选 `languages` 类型检查失败保留，明确数组初始化后完整重跑通过。

## 最终真实浏览器与视觉

正确 `build:e2e` exit0；同一套六文件 **33 / 33 普通 PASS**（原 29 + root 临时 4），82.803s / exit0，0 unexpected / skip / flaky，errors[]。使用既有 production harness、单 worker / retry0 / 原超时；不改旧断言。

| 检查 | 独立实测 |
|---|---|
| 真实 A4 模板与内容 | 姓名字号比例保留，所有文本 Range 均在纸张内；桌面填充率 0.712294、手机 0.716140 |
| 首屏与三视口 | 桌面纸张 top135.5；实际查看 1440 首屏及 1280 / 390 全页图，无页面横溢；首屏价值/CTA/样例并列，手机分列 |
| 正常字号等价全文 | 两视口可原生展开，14px 正文，工作/项目内容存在，无横溢 |
| 可访问性与降级 | 原三视口 axe serious/critical 为0；键盘/焦点、reduce、禁用JS可读全部通过；新增 FAQ Enter 开合通过 |
| 样例与真实数据分离 | 首次首页后真实业务库 resumes / jds 均0，检查只读且升级时 abort，不创建空库；没有展示样例落库 |
| 首页与原六主导航 | 两视口首页 Link 在视口，键盘可回根页面，原主导航 Link 数6 |
| 编辑保护与主动续作 | dirty 点击/键盘离开 confirm、取消保持原页/输入；保存后离开无多余确认；回首页不自动跳走，主动继续编辑保留内容 |
| 手机入口直接补偿 | 900视口编辑壳手机812 / 桌面900；模拟导航变量76后手机784，保留安全区变量；不冒充真实iOS人工测试 |
| 直接业务/PDF回归 | 原未保存3、RS3十五模板8（含真实PDF）、UX9、视觉/a11y7、性能2均通过 |
| 原性能预算 | DOM P95 14.4ms≤100；warm PDF P95 74ms≤250，原预算未改 |

最终 JSON、log、三视口图、trace/附件及同 probe 源码保全于 review `temp/homepage-review/final`。临时 probe SHA256 `8A5B5DBA7595973B16DEE2E8EC2AE4E6E38E17F21EC6661B25233D108A5B81D7`，确认复制/保全一致且未 tracked 后只移除该测试目录文件；不计入正式181项，不交付旧测试修改。root 已通过本次有限视觉裁决。

## 最终门禁、合并与主线

最终候选 a044a58b 串行 `contracts:check` 和完整 `TURBO_FORCE=true pnpm run check` 均实际 exit0，五阶段9/16/16/9/8全成功、全部0cached。Web540、API112、API contract67、local156、domain196、client28、mock58、UI43、extension77通过；最后正常构建19/19页。最终门禁使用b038完整生产，没有移用旧eb25结果。日志保全于 final/contract.log、check.log。

337冻结tracked文件逐SHA256与main未变契约相同（different0），Git tree仍5de6d5403b8ba503e248be18dd74299b4a1bdd96；frozen-sha256.json保全。门禁后review/作者树clean，候选与作者完整生产零diff，旧测试/预算/禁区零diff。独立裁决 **PASS / REVIEWED / 可本地合并**。主线还须重放完整零缓存门禁、同有限浏览器并最终清两E2E标志正常构建；没有提前宣布新事项完成。

main 5a49c10记录裁决后，在主仓/作者/review clean状态由root本地合入最终作者fa4e7dd→69a03b08d1d716e59787ed1050d1b2f4b56a20d8，无冲突。合后全部apps/packages/scripts/锁/配置与受测review零diff；**PASS / REVIEWED / MERGED候选**。main最终检查正在执行，证据temp/homepage-showcase/main；未push/部署/发布。

main 95021d3（生产69a03b0）最终串行contracts与完整TURBO_FORCE根check已实际exit0，五阶段9/16/16/9/8全成功且0cached，Web540/API112/契约67及所有包通过。337冻结tracked逐SHA与review相同/different0，main frozen-sha256.json保全；main源码/脚本/锁/配置与独立受测组合仍零diff。最后正确build:e2e、同33浏览器和正常build正在串行执行，结果待验。

### 最终主线验收与停止

主线3f64766（首页生产69a03b0）正确build:e2e exit0后的同33浏览器 **33 / 33普通PASS**，72.596s / exit0，0unexpected / skip / flaky，errors[]；完整result.json、browser.log、test-results/图/附件和同SHA probe保全于main `temp/homepage-showcase/main`。两视口所有新增断言全部执行，纸面填充率仍0.712294 / 0.716140且无裁字；六导航、正常全文/FAQ/样例不落库、dirty保护和主动续作、三视口a11y/JS-off及原编辑/PDF/UX回归均通过。主线DOM P95 14.9ms≤100、warm PDF90ms≤250，未改变预算。

执行后确认临时probe SHA与保全源码一致且未tracked，仅移除该文件；main源码clean。清除两NEXT_PUBLIC E2E标志后，正常Web build实际exit0 / 19/19页，normal-build.log保全，静态产物4010测试API地址命中0；没有留mock构建给用户。最终main/作者/review clean，全部17树实时身份再次核验，三个历史dirty原样保留；源码/脚本/锁/配置与独立候选零diff、337冻结tree相同。3100/4010/3103/4012没有已确认Listen，未运行长期launcher，不虚报已启动。

最终裁决 **PASS / REVIEWED / MERGED / LOCAL TRIAL READY / 首页事项COMPLETE**。停止本次有限改进，不再扩展旧QA/UX审查。用户可通过原桌面脚本查看正常构建，新两条就绪路径默认进入根首页；实际脚本运行事实仍单列NOT RUN。最终桌面/手机主线首屏副本保存于main `temp/homepage-showcase/home-first-1440.png` / `home-first-390.png`，可向用户展示。没有push、部署、发布或真实数据/付费请求。

## 结论边界

首页说明按实际实现明确本地持久保存与请求期间临时处理、AI 经服务转发到配置 Provider；无客户背书、成绩保证或真实用户数据。样例明确虚构并使用真实 ResumePaper。启动脚本 AST 解析 errors0，静态两条就绪打开目标均 `/`；本次改后没有运行长期 launcher，不声称长期服务已启动。保留原试用验收的真实付费 Provider、Docker/Linux、人工外站扩展、屏幕阅读器/人工打印及安全B级边界，不扩大为公开发布通过。
