# JDLens V2 集成状态（当前运营快照）

更新：2026-10-19。当前阶段：**远程更新与打印竞态修复均已独立审合；冻结真正main最终全门禁与默认fresh包；CU验收按用户要求后置**。本页为恢复唯一入口，不能用旧聊天摘要或归档中的 OPEN/PASS 覆盖当前事实。权威仍为 PRD > 获批决策 > 冻结共享契约 > TRD > 验证实现。

## 1. 当前授权与唯一下一动作

用户已指派本窗口 `/root` 为持久主持/桌面与首发收尾负责人，自主计划、开发、独立复审、验收，本地 Conventional 提交和审后合并已授权。**push、tag/Release/草稿、公开仓库、部署/上传、开云账号及付费仍须最终确认。** 没有创建 goal 工具目标。

最新明确指令：**“先开发新功能吧，CU验收后置”**。当前不要调用 Computer Use；允许代码、无窗 Electron/port0 合成服务、自动化和独立审查。不是取消原桌面首发目标，也不是接受未验收项。远程更新体验已选“提示新版本，用户确认后下载安装”；实现为确认下载、正常关闭后下次新进程再确认安装。

**唯一下一动作：** updates 3e3f3af（merge13acad7）、CLI 47a7fb9（mergee9de61b）及有限PASS/REVIEWED打印竞态b3874d1已本地审合，最后merge **03864af9157f0c394487a8215f159a160e3f6ce7** 无冲突/clean/a289。本记录提交后的完整main SHA固定用于 `final-main-updates-gates.ps1`：frozen→contracts→无缓存全check→E2E build→原245加新1共246浏览器→最后normalbuild；全部成功才默认fresh package并静态全资源/hash/fuses/许可/路径/来源链封存。该周期未完成前不得改main源/HEAD或重建共享输出，进度保留ignored原件，结束后统一更新本页；不能把此前a7门禁或作者/独立单例当最终main PASS。原245断言/逐项预算/retry不改，父进程局部NO_PROXY已有真实证据修正。真实test-only fresh包→CLI正绑定与同长篡改负例已核。CU/真实NSIS和线上国内分发仍后置，未发布。

## 2. Git、职责与恢复

- 主仓固定 `C:/Users/KAIR/Desktop/JDLENS-V2`，main 本记录前 `03864af9157f0c394487a8215f159a160e3f6ce7` clean；打印候选3文件已审合，其余生产源等于a7。本记录提交后SHA由真实Git获得，不能猜测。冻结 contracts tree始终 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`，禁止无CCR改动。
- origin私人仓库 `https://github.com/KAIR38324/jdlens-v2.git`；最后现场远端main `b415a1dc8966cd9d3855f76db461769c6fcb2ae8`，Release列表[]。本批没有push/tag/Release/部署，后续外部动作前重新只读核实。
- 已注册68树。本次恢复逐原66树HEAD/status、main及branch-vv已完成，收据 `temp/windows-desktop-host-review/recovery-final-main-updates.json`；三历史dirty保持。第67作者树及第68复审树当前均b3874d1/clean STOP，临时变异已精确恢复，已记录PID身份终检0存活、3100/4010 TCP0。主仓无运行中HEAD冻结；下一固定main全门禁期间端口及生成目录由root独占，其他角色禁止重建/改源。恢复时仍须按AGENTS重新核全部树。
- 永不读/参考旧 `C:/Users/KAIR/Desktop/JDLENS`。不reset/stash/clean/delete历史树；feature owner不得写main/STATE或自判PASS/merge。只有主持维护本页及本地合并。

| 树（均 C:/Users/KAIR/.codex/worktrees/ 下 JDLENS-V2） | branch / 最后核HEAD | owner / 当前状态 |
| --- | --- | --- |
| windows-desktop-updates | codex/windows-desktop-updates / 3e3f3af8361f2225b7037696ee612919162d0c3e | clean STOP/写权交回root；生产944d4a7，后续仅两个无执行模式前置和docs；46源主持hash核0 |
| windows-update-release | codex/windows-update-release / 47a7fb983570acae2056e957175135ffe093c063 | clean STOP，独立复验及主持hash核已关闭，已审合main |
| windows-update-package-proof | codex/windows-update-package-proof / 16fb06fd9097c6ac7431eeeabfebf99fc963c520 | clean STOP；仅3文件test-only提交，真实fresh/CLI正负链已核；禁止合main、执行Setup/JDLens或安装，私钥在自有Git外Temp |
| windows-preview-print | codex/windows-preview-print / b3874d17052d55371b26e2b4e4c43aeb865f7344 | csp_independent_prepare clean STOP；仅分页器+新4unit/1browser，149原件主持核0异，不自判PASS；旧proof树只读 |
| windows-preview-print-review | codex/windows-preview-print-review / b3874d17052d55371b26e2b4e4c43aeb865f7344 | update_network_independent有限复验完成clean STOP；4unit/单谓词mutation/恢复/同1browser；40原件主持核0异；旧review树只读 |
| windows-desktop | codex/windows-desktop / b264061c07373b1e9b938913ec7ff501972745e6 | clean只读；封存中间安装包源，禁止再写 |
| windows-desktop-review | codex/windows-desktop-review / 3f4e00551c4743a744694b1421ca92570eadf838 | tracked clean STOP；controller与Task8独立审已完成，主持分别核234/138项0异 |
| windows-desktop-secrets | codex/windows-desktop-secrets / 6392e3ffbaacdeb6d2deec1b053f76d48c5719aa | clean STOP；Task7 47a7原49/noGit/坏.git复验已关闭，历史证据保留 |
| windows-desktop-csp | codex/windows-desktop-csp / 76b5c1eb1ddff88fae0613b461c16248a8f76730 | clean STOP，帮助页修正已合main |
| windows-release-sse | codex/windows-release-sse / a12f888db30dad95c759e4e99c642d1539c6b95c | clean STOP，已审合main |

三历史dirty保持原样：pre-uat-qa e6020c954af4df500448e18844ba67592f888c86 的两tracked（pre-uat-local-privacy.spec.ts/PRE-UAT-QA-1-Delivery-Report.md）；rs3-review detached341dac080d2168ba86b542904827719c5a9ae87c 的 untracked rs3-review-pdf-parity.test.ts；uat-a01-review detached56da57fab2a618825e009f084a2af614d44368c2 的两untracked uat-a01-host-probe.mts/uat-a01-jd-page-probe.mts。其余历史作者/复审树不擅自复用。

### 本次现场结论（优先于下文历史进行中描述）

- 真main a7b2f162：frozen0/5.599秒、contracts0/125.239、全check0/633.130，强制无Turbo缓存，五phase成功/总数10/10、18/18、19/19、11/11、9/9且cache全0；desktop50、API168、Web705均绿。E2E build0/81.088。原件 `temp/windows-desktop-host-review/final-main-updates-a7b2f162-651571643cc34192a232e05878507506/`。
- 首次browser启动前真实0测试/native1：父HTTP代理使Playwright把loopback代理HTTP400视作端口可用；只对子进程父环境设置NO_PROXY loopbacks后真实探针available由true变false，未改配置/测试/预算。原红和`browser-proxy-readiness-receipt.json`保留。
- 原245全跑在`final-main-updates-resume-a7b2f162-c41e0ebc183b448c80f22ddd61362281/`，worker1/retries0/traceon/native1/1019.149秒，244 expected、1 unexpected、0 flaky/skip；唯一作品辑跨页测试在其原120秒预算超时，非所有测试统一60秒。四generated evidence逐Buffer保全后恢复，main clean，normalbuild未开始。
- 原样单test在`portfolio-original-repro-07401451cd7545618bffde9e52f5ea33/` native0/11.654秒。独立两trace完整DOM引用解码均见standard4页在print期间变relaxed1页；绿例仅截图抢先成功，screen返回仍1页，不能称环境波动已关闭。只读代码定位globals.css print隐藏pp-measure，与字体tick/400ms自动密度sig重测相交；先清可见页再测零rect而margin/gap仍非零，实际仍在pp-sheets产一页。新修复须print保留有效分页、screen重测最新sig，先RED后GREEN并独立复验。
- test-only真包16fb06f：默认fresh原命令0/496.507秒；Setup128230821bytes/SHA256 `0e8b9b9e4ce24568732dd9aa660520b6bba2f578458ceb97717955ae511a3674`，ASAR6闭集/完整4705文件/4630 runtime/6fuses/许可闭集均核；真实prepare0/108.050秒、sign0/43.582秒、生产authenticate正控成功，Git外发布副本逐字一致；第二prepare0后只翻转复制Setup第0字节同长度，sign1/UPDATE_RELEASE_SETUP且0 envelope/上传清单。82原件主持核hash0；独立另核82/源码一致。私钥未读/输出，未执行EXE或请求线上更新源。
- test-only静态非作者12原件主持hash核0，report SHA `8fcfec4db4cd2e3e97935d9834aa492228a750b5ad772e191a1e325f0ba55aea`；CLI crosscheck report SHA `e8bdc282a7eecd26f2c6ebf4238acd4cc27e0adc07ead8f335c739d95c0c941d`。主持收据`proof-{static,cli}-evidence-verified.json`。仅test配置版本/公钥，与默认main不是同一包；不执行/合并proof树。
- controller/YAML、CLI Git failclosed、Task8 producer混合大小写Git过滤/许可闭集均已有限PASS/REVIEWED并合main；下文“待核/未关闭”属于逐次历史，最终结论看本节及“主持有限接受”段。lazy-val metadata+补充MIT notice来源例外保留。真正默认main包、最终全浏览器及CU/NSIS仍未接受。
- 新分页候选b3874d1：原a7三个unit实际RED/native1多页变1；同新增browser真实print隐藏测量后Expected3/Received1、native1，代理启动0tests方法红另封存。中间fix三unit/browser绿后，主持发现同步MQL true先于enter通知的恢复遗漏，新增第4例在中间组件821403d9上真红，最终fbf1b0af记住同步观察后同4例绿。unit1直接覆盖print中fonts settle，不单凭标题称其覆盖预排60ms；真实browser推进字体/自动密度生产任务。最终709unit、lint/type、E2E build、同1browser、最后normalbuild均0；仅3文件，2037其余既有文件逐字未变，原245未动。主持全文读源/report并核149原件+3Git源/13原生阶段0异，`print-author-evidence-verified.json`，receipt SHA `5da65fac4bc6ba73985b93b69c1a709bb524a74a956d201ee118e3584115792f`；尚待独立结论。
- 第68独立树frozen0/37.512秒/clean/a289；预读生产fbf1b0af/unitca3f7dc9/E2Ed2850cd6三个完整SHA与候选Git一致，未确认新阻断。主持核前置10+预读8原件0异，`print-review-preparation-verified.json`。预读不等于测试或接受；已明确ff/有限独立运行授权，等待最终证据。
- 打印修复最终独立report SHA `b570cabead767f6c6545b3c35d6914d2818de6594af2ea7ddbec3b154750f805`，receipt SHA `4dedb677bb13da0dc86552da5526aae314028a0fe652170dda4b0c7f4a566059`：4unit0/9.534秒→仅layout入口isPrinting谓词false，原2断言pages1>1真红/native1/9.730→精确恢复4unit0/9.133；domain0/2.282、E2E build0/80.604、同1browser0/11.114（原60秒/worker1/retry0/0skip/flaky/unexpected）。主持全文读报告并核40原件+3Git源、精确单行变异、JSON统计0异，`print-independent-evidence-verified.json`。外层CIM观察误计自身短暂conhost致native1方法红保留，实际browser native0不改；所有已记录PID/创建身份终检0存活，非重跑或放宽通过。**有限源码PASS/REVIEWED，可合main**；最终主线全门禁与默认fresh包另验。
- 独立打印诊断report `browser-diagnosis-2026-10-19T04-27-08-852Z/REPORT.md` SHA `cca65513e4464aaedb6fa7912bea824e71deb7b664c3f072d6a547272e789361`；主持核17索引+原log/两trace+8Git源对象0异，收据`print-diagnosis-evidence-verified.json`。
- 主持ignored最终打包测具有限审查发现M1副本不可变表述过界/M2转义与UTF16及ENCRYPTED完整PEM漏匹配/M3缺独立resources根闭集。只修测具：明确唯一副本复制后全hash、有限PEM模式扫描、精确5项普通类型；独立51非密钥控制和根闭集正负控0，修后report SHA `4c667a3c2f3e421dea48627440da9139ccc6705e358fe0009cd268c6aa1f615b`，主持核9索引/4当前输入0异，`package-helper-method-evidence-verified.json`。不当作默认main真实制品PASS，未改产品源。最终门禁runner仅父子进程NO_PROXY加入loopback，原预算/断言不改。

## 3. 已合main且已关闭的源码范围，不重复重审

- Key73776d9适配层：独立78c3/647e上真实Dexie负例/CAS mutation、完整根check通过，合9070；真正main2c99契约+无缓存check0/856.827秒，五phase9/16/17/9/8全0cache。只代表适配层，不是全安装Key接受。
- SSE a12f888、R10 offline本机parse/离线epoch6392：独立3ed报告，真实浏览器/guard mutation、34定向及25包gate全0，84原件主持hash核0；现已合main。T21a防线已从expected-failure转为真实普通成功，不弱化旧预算/断言。
- R05 PDF utility精确pdfjs两行patch8b5：主持独立真实Electron7组及撤回判别的422→200变异；R08 external确认5446/R09缺preload闭合09d：实际Electron独立10组。均源码有限关闭，原样安装对应项仍后置。
- R01物化长路径5c7/R05 compiled domain补件9f94已审；CSP standalone889（依赖8344）严格/relaxed语义，独立禁/允字符串代码生成36/985各全绿、与原Ajv完整issues一致，原EvalError红保留；未放宽CSP/契约。
- A11 cache7f8/A12 routesc9：独立真实FS/LRU/路由及flush=true184写变异、作者73HTTP和4630集合hash两重启不变；70作者+24独立原件主持核0。已合b264并进main。
- 原browser独立精确4a，报告3f：node2、T16/T17两绿、完整245普通成功908.641秒/worker1/retry0/原60秒/0skip/unexpected/flaky、最后normalbuild0；476原件主持核0。只含当时源，不替最终main组合。
- 帮助76两行alpha.0已独立审合4101。新真实备份appVersion硬编码偏差由主持13168b577b29a26ae253882c7ba0ea84966e75bc两行读取root静态版本；非作者审路径/无语义变更、原22backup测试及lint/type/最终normalbuild全0，最终build stderr空。旧ZIP和contracts未改。

真正main早先298bf0ac链仅frozen0/11.18秒、contracts0/84.83秒；check运行中因发现help旧版本，主持任何源码改变前精确停自有40进程，旧check未完成，browser/normal未开始。`final-main-298bf0ac/`保留，不算产品红或main PASS。新通用runner `temp/windows-desktop-host-review/final-main-updates-gates.ps1 -ExpectedSourceHead <固定mainSHA>`与Buffer逐字保全4历史generated evidence的helper已语法核；只有最终稳定源才执行，测试中不改HEAD。

## 4. 新远程更新：方案及已核证据

计划38513b5（先12ef独立审后两明确）已合main f6dcfed：build-time固定HTTPS/base/channel/Ed25519公钥；默认`{"enabled":false}`，无配置0联网。单bounded canonical envelope签原manifest bytes、全SHA512、严格app/version/channel/sequence/time/路径；SDK精确6.8.10，builder26.15.3/Electron44.8.0不升级。main-only原生Help，不加Web bridge/API/DB/CSP/fuses面。无生产私钥、真实域名或云账号。

工作中只确认下载/进度/取消，完成不quit/relaunch；仅用户下一新进程成功单实例锁+ready、任何Window/utility前固定startup快照，公开SDK check/download离线恢复后再次确认安装。普通退出0安装。使用typed protected两个窄适配，禁止写SDK private cache字段；no-elevate/no-shell固定per-user NSIS `--updated,/S`。有publisher时另严格Windows签名+真实SDK verifier；当前unsigned不冒称Authenticode通过。

| 精确源/切片 | 主持/独立结论及证据 |
| --- | --- |
| dfc8d4f3afe5b51f8032f5532be2cff64fe5cf0e manifest/config | 原b9两真实边界：PEM后缀可带private/第二块/junk、outer重复字段；原83为75绿8红，fix同断言83/83/native0；去签名3真红。主持全文源码/report、38红+24绿原件hash核0。**纯模块PASS/REVIEWED**，不等于整个更新 |
| D0 sync spawn | 真Electron44.8/内嵌Node24.22四无窗控：有效pid→SDKquit；ENOENT pidundefined/文本EFTYPE throw→SDKquit0；exit7 child仍quit，所以只认OS交接非安装完成。主持全文报告、31原件核0；无需扩大before-quit gate。EACCES/UNKNOWN只有后续注入控制，不冒称真实OS码 |
| f8eb786df6cd8f8a50470c078820136369772953 cache | 主持完整读b6+f8，从Git对象实际普通Windows FS26绿/native0；仅移去SHA512比较25绿1真红。路径/admin/hash/坏state/缺件、未知文件全保留、hardlink/junction、半包intent重试、迟到不同digest不删marker等；**纯FS边界PASS/REVIEWED**，metadata为明示合成形状。原件update-cache-independent-f8eb786/ |
| 同f8 SDK三进程作者探针 | 真实SDK6.8.10 public check/download，首次HTTPS1wire、第二新进程server已关/guard0/wire0冷恢复、第三缺件/同长改包SDK前拒；无.updaterId/Window/install。URL localhost:port与精确CA只helper DI、7byte不可执行fixture、forceDev只helper。主持全文报告并核38原件0，不能改叫正式包/安装 |
| 同f8非作者wire | 10原版进程native0：合法/同源及跨port302目标0、错长度/编码/206、坏hash/截断、坏证书wire0、cancel1024/131072后重试第二GET成功；敏感canary头全0。仅不装guard变异native1、真实目标1/完成1，原断言有效。主持全文报告并核70原件0。**有限下载wire复核PASS/REVIEWED**，metadata fetch/线上CDN/安装不在此范围 |
| 80395cfc90234c6fd6905a99ab8237b6d82aaaf5 controller/menu/localYAML | 主持已全文读生产及原tests/desktop diff：启动前确认、busy/generation、workbench后24h check、默认取消、运行时精确本地YAML先验；非作者8组+once门mutation已跑，最终report/原件仍待主持核，不先判整体PASS |

SDK/report原件在updates树 `temp/desktop-update-author/{d0-spawn,sdk-cache}`；wire/controller在review树 `temp/update-network-independent`；crypto/CLI独立在Key树 `temp/desktop-remote-update-independent`。主持验证索引 `update-{d0-artifacts,manifest-independent,evidence}-verified.json`。仅Key/安装合成标记，不含真实用户Key。

### Task7当前有限阻断与Task8进行中

Task7 c5a1a2c代码/报告候选原作者为28unit/2contract，主持全文生产/tests/report并核21原件+4精确Git源hash0。独立49为48绿1红：GIT_CEILING_DIRECTORIES让Git发现失败而在工作树生成ephemeral私钥，P2本地误配边界，无远端签名绕过。b59已过滤Git子进程GIT_*，原49/49绿、sourceClean2/2→1/2变异有效；**新真实PATH仅System32导致git ENOENT/null仍native0生成仓库内private/.pub**，同一P2尚未关闭。原作者正在只区分正常Git外128诊断与工具/异常发现失败的failclosed小fix，禁止默许或合入未复验源。caller环境/全局Git不改。报告RELEASE-{C5A1A2C,B59BDFD-FIX}-REVIEW及最小repro保留。

Task7固定provenance/v1由package真实fresh/smoke/fuses成功后产，CLI重验固定路径/HEAD clean/版本/锁/配置/Setup ASAR runtime全集/hash/实际fuses，不当作密码学attestation。synthetic receipt仅单元；真实fresh包绑定仍NOT RUN。CLI仅离线keygen/prepare/sign，不上传、不自动生成生产key。必须从匹配sourceHead的冻结干净checkout操作，不能拿别SHA报告手拼真实收据。

Task8 5b1754910cebddd3cf4a97b559e9a486786cb91a + 运维cc5501已提交，主持/非作者审查中，未跑真实fresh包。实际metafile发现supports-color可选依赖须收入。lazy-val1.0.5原包/固定上游commit只有author Vladimir Krivosheev/license MIT元数据而无LICENSE；主持核一手元数据后准许明确metadata+标准MIT补充notice，不能伪称原LICENSE/发明版权年；组件注明licenseEvidence及来源/hash，保留这一provenance例外，不改SDK或跳许可守卫。producer资源固定resources根app-update.yml/updater-components.json/updater-notices.txt，与runtime manifest分开；ASAR原四入口+package闭集、6fuses、禁elevate和privatekey/测试CA保持。

本次恢复新增候选（尚不判整体PASS）：controller `controller-review-80395cf/REPORT.md` SHA256 `37348d0a98a62479e22c12176381eccc93d204d7a1a8269303ab79d66b0a3ffe`，索引234项待主持核；Task7 47a7仅正常Git外C-locale明确128才允许，Git缺失/坏.git真实反例作者先红后绿及五gate0/35test/2contract待独立复验。c3992a74f2fb48fd10d06796442d7ac8d2f2ac33 仅PowerShell签名查询加固定ProgressPreference，实际非PE仍UnknownError/reject，CLIXML596B→0B，正签名未验；raw receipt a40babbdc284d2e305dd8b8dc92865bf6375e6add3ec1925c74070d8a77c8825待主持核。

### 主持有限接受与新增producer返修（2026-10-19续）

主持已全文读803 controller报告并核总索引234原件、10个精确Git源hash零异；首轮8原版native0/启动once单门变异native1，两个新增OS观察方法红完整保留，最后非PEUnknownError拒绝控制0。**controller/本地YAML/无提权交接边界有限PASS/REVIEWED**；成功apply是明示stub，真实业务UI/NSIS不在结论内。c399一行diff与5个raw/hash已核一致，仍要求error/stderr/非Valid拒绝，不冒称正签名接受。

Task7 47a7最终非作者原49断言逐字不变49/49/native0，原CEILING/noGit及新增坏.git都实际拒绝且0密钥文件，正常Git外正控制仍0，sourceClean单谓词变异2/2→1/2/native1有效。主持已全文读最终报告，三轮独立receipt的34/36/43原件、各12合成产物+4依赖+5Git源及协议源全部hash核0；作者两fix各10原件+4Git源也核0。**CLI合成消费者与本地Git发现边界有限PASS/REVIEWED**，真实fresh制品正绑定仍待做。最终独立收据d3b28431eb220fab28b8d7e1a561c95b82e81507aa04b989e728bec8498331fd，复验者clean STOP；主持核据见`update-new-evidence-verified.json`、`release-independent-evidence-verified.json`。

Task8主持全文读新增producer/notices/package/build/smoke/builder/运维文档，另实复现producer用大小写敏感过滤遗漏Windows `GiT_DIR/GiT_WORK_TREE`，在updates树错误返回release HEAD，原红`producer-mixed-case-git-red.json`已保留。作者944d4a77057addf4ce86012554dc2798e654daaa只改局部env为`/^GIT_/iu`并补真实twoGit正反测试，待非作者有限复验；Task8整体尚未接受。作者child原样协调器明确stub smoke17/build19均不产新/旧receipt，移invalidate或跳smoke两原断言真红；主持读报告并逐核实际总索引227项0异，非真实打包smoke。原作者消息410统计不作为结论。

Task8最终非作者报告`package-attempt-2026-10-19T03-41-41-366Z/REPORT.md` SHA256 `58ff1ac35d935c598aaafc05cde32e5a776bbbace21771b9d683803e203aefd7`已主持全文读并核138原件/41精确Git源0异。实际main重建178inputs，15bundled/17components/18许可原文及metadata逐canonical bytes/hash一致；独立--staged、--built、smoke17明确stub控制和只移invalidate后的同断言真红有效；944实际mixed-case Git返回正确clean updates HEAD且caller env原样。两个helper方法红保留。**Task8源码/许可闭集与父协调边界有限PASS/REVIEWED**，实际fresh/ASAR/fuses/真实CLI包绑定仍待固定main。

最终作者3e3f3af clean，handoff receipt `595f031b016a1212c9e3cc55e99721fe07cba0accaea828e6ae6de952d5391d7`，46源逐Git字节已主持核0；fe364/cc5c/b0d/3e3最终前置脚本和说明主持全文核，两个脚本均无安装执行模式，G8与实际草稿/任务保持NOTRUN。b0d只修PS5无BOM中文literal兼容与局部hash变量；不改生产。原branch/source责任、契约a289、main产品alpha.0和CU后置保持。当前源码候选可本地组合，不等于完整产品或发布PASS。

## 5. 原样安装已验与CU后置安全状态

- b264不可变中间Setup `C:/Users/KAIR/AppData/Local/Temp/JDLens-candidate-b264061-fGUFoE/JDLens-2.0.0-alpha.0-x64-Setup.exe`，128133111bytes，SHA256 `a4a49f41cbed11e4f12f6fc0fc7e11e0abb17d67fa629ead6af0843859c78ad4`，Setup/EXE NotSigned。默认fresh package0/344.07秒，24附件+receipt共25hash核0；4627payload+3metadata=4630/115组件/0links，最长原安装目标225。不是最终含updater包。
- 真b264-over-9f NSIS已native0，四外部canary全hash保留、内部正常删除；32061FSW/0overflow、17process含精确leaf旧卸载器。真正安装全4630集合/hash/0links/6fuses/ASAR再验0；profile升级前后144文件/16914371bytes逐字同，完整合成Key UTF8/16LE明文0。
- 原样b264真实拒写program ACL下，旧向导/Provider保留，创建母版 `5b80684f-38f3-4c58-9f38-0f0143bfa3b7`，编辑头衔已保存revision2，CSP原红不再出现。ZIP实际3405bytes/SHA256 `cf3b37e5426499eb8c01991e050d0aab518c28c78db0403341c75fc0fd3b2671`，用户手动SaveAs；非作者12成员/11集合/全部checksum/schema/依赖/三篡改控制绿，主持完整合成Key解压扫描0。原样坏hash ZIP明确拒写确认；额外成员曾输错测具名，不算产品红/闭集通过。
- **CU按用户指令后置且本turn物理Esc后禁止再调用。** 程序原SDDL已精确恢复，`temp/windows-desktop-host-review/installed-ui-context.json` 的programAclRestricted=false，activeAclBackup为installed-b264-original-acl.sddl。实际安装leaf：`C:/Users/KAIR/AppData/Local/Temp/JDLens-installed-a2a9786479f246db832e2b1042c06cfc/中文 安装/JDLens`。原样app最后仍在运行，未强停，后续任何安装先核owned PID/31873。
- 活动profile为普通 `C:/Users/KAIR/AppData/Roaming/JDLens`，本轮开始前不存在、ownership标识合成；isolationRevision3，**不是junction，不能当link删除**。Codex宿主虚拟化realpath可映射LocalCache/Roaming，不能靠字符串不等误判/乱清理。旧自建junction target完整保留在ignored synthetic-profile；禁止读/替换真实用户目录。ctx.syntheticKey是仅测试标记，不打印/提交。
- 仍NOT RUN：合法2.0/2.1 ZIP实际恢复/往返、新独立自定义版本和母版不变、真正多页A4/Letter PDF、安装后Key真实重启解密/恢复、原样外链取消/键盘缩放、最终含updater安装升级及真NSIS。真实无Node干净VM/Windows新用户、真实付费Provider、云CI、公开下载链路/真实国内CDN也未验。保持源码/合成/实际安装分层，不移旧PASS。
- 历史A08曾旧siblings被清理原因未知，正确注册受控后未复现；A11原包cache291长路径卸载native2→仅66生成cache保全移出→同包native0直接因果已修。旧R02 LevelDB junction profile失败根因未知，新普通profile原样可用；不因此迁SQLite。不要重新开启已关闭源码审查，保留历史红。

## 6. 原产品、媒体与档案

唯一事实母版/逐提案/CAS与不可变来源、自定义原文无Key离线组装保持；业务存储仍IndexedDB/Dexie，不增第二真值或服务器业务库。契约2.0/2.1冻结，不因产品alpha发版改号。后端无状态，Provider请求必要内容/Key，不能写完全离线AI/全库已加密。

原M5/CCR13/主页/全QA本地试用完成不重做。原85d7e2a true main曾五链全0/245=244+T21a既定expected；现T21a已修普通成功，但本轮最终组合仍另验。发布只能称实际证据对应 LOCAL TRIAL/CANDIDATE，不能在CU/外部矩阵未验时说RELEASED或稳定全平台PASS。

视频与制作源码/说明只保留本地，不进GitHub或安装包。MP4从未入Git；当前媒体取消跟踪55bcd29、授权同步b415a1d历史保持，不重写历史或复加视频。

本页此前完整76KB逐次记录已无损内容归档（只统一LF）：[INTEGRATION-STATE-ARCHIVE-2026-10-19-REMOTE-UPDATE.md](INTEGRATION-STATE-ARCHIVE-2026-10-19-REMOTE-UPDATE.md)，76426 bytes / SHA256 `91605529beaac9c3c261f0b740d70d8bd3dd074ed329cf4cb3fd61f9b8d4771e`；原物理副本亦ignored保存。更早归档见其中链接。必读桌面交接/首发准备、PRD/TRD/M0与主持手册仍有效；归档是证据历史，不是新的授权或当前状态。
