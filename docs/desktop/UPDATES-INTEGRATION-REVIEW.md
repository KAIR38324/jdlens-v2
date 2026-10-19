# 远程更新：本地集成复审与验收记录

2026-10-19。主持结论：远程更新的本地源码、完整自动门禁及本次默认 fresh 安装包的有限静态范围 **PASS / REVIEWED**。已完成独立复审与主持证据核验；CU、真实安装升级和线上分发仍后置，不代表完整产品接受或发布。

最终受测生产源固定为 `b14ec5681130d3cdef807f4905476dc9b7c297b4`，产品 `2.0.0-alpha.0`，冻结 contracts tree `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。本次收尾仅提交文档；提交前后须核对所有非文档 tracked 文件与该受测源逐字一致。用户要求先开发新功能、CU 验收后置；推送与正式发布须另外确认。

## 已实现的行为

当前构建的在线更新默认禁用。维护者配置固定 HTTPS 源、频道及受信 Ed25519 公钥并重新打包后，工作台成功打开时至多每 24 小时检查一次，也可从帮助菜单手动检查。发现新版本先提示，用户确认后下载；帮助菜单显示进度并提供取消。

下载完成仅提示保存资料、正常关闭后重新打开。普通关闭不安装，活动工作台不会因更新退出或重启。下次新进程在任何工作台或 utility 启动前，对已有候选进行离线恢复和完整验证，再询问是否安装；默认稍后。安装器取得有效进程 PID 只记录系统交接，安装完成及新版成功启动仍须另验。

更新源及信任根固定在构建配置中；客户端不依赖 GitHub 分发，不接收命令行、环境变量或远端清单指定任意 URL/命令/新根公钥。签名覆盖原 manifest 字节，校验版本、频道、时效、发布序号、路径和完整包 SHA512；拒绝重定向及异常响应。独立更新缓存采用普通本用户目录与文件闭集；异常缓存保留未知文件并停用更新。业务存储继续 IndexedDB/Dexie，Key 与业务备份规则沿用既有实现。

## 已关闭的有限源码复审

| 范围 | 已核证据与结论 |
| --- | --- |
| 签名、配置与防重放 | 独立原83断言修后全绿，撤签名校验触发真实失败；SPKI 后缀及外层重复字段反例保留。有限 PASS/REVIEWED |
| 缓存与网络 | 实际 Windows FS 26 控制及仅撤 SHA512 比较变异；真实 SDK 三进程冷热恢复；独立10组实际 wire/取消重试与撤 guard 真红。有限 PASS/REVIEWED |
| 控制器、菜单和安装交接 | 独立8组、启动一次性门变异、真实 Electron 同步 spawn 正反控制；运行中不安装、普通退出不安装。成功 apply 的受控替身与真实 OS 交接分开记录。有限 PASS/REVIEWED |
| 离线发布 CLI | 固定来源收据、全资源/hash/fuse 重验、Git 外密钥边界；原49控制及 Git 缺失/损坏/.git/环境重定向实测，单防线变异有效。有限 PASS/REVIEWED |
| 打包来源与许可 | 实际 bundle 17 组件/15 bundled/18 许可材料闭集；父协调失败不留旧来源收据，混合大小写 Git 重定向修复独立复验。有限 PASS/REVIEWED |
| 打印分页 | `b3874d1` 已审合为 `03864af`。原真实 print 使作品辑多页变一页，原样单例浏览器复现一度绿只是截图抢先。新增4 unit 与1真实浏览器反例后修复；独立4绿→仅撤布局守门后2原断言真红→精确恢复4绿，以及同1 Chromium 绿。有限 PASS/REVIEWED |

打印修复仅改变分页器及两个新增测试文件，原245浏览器测试、断言和预算保持原样。打印期间保留最后有效分页，恢复 screen 后重测最新模型，并处理字体、自动密度及延迟媒体通知。149作者原件、40独立原件和精确 Git 源字节均由主持核验。

许可来源例外：`lazy-val@1.0.5` 原包/固定上游仅提供 author/MIT 元数据，没有 LICENSE 文件。组件清单明确标为 `package-metadata+supplemental-notice`，附单列的标准 MIT 补充 notice；未伪称上游原 LICENSE，未发明版权年份或持有人。这项来源说明继续保留。

## 真实测试包与离线发布链

独立 test-only 分支 `16fb06f` 仅改产品/desktop 测试版本及公钥配置，禁止合入主线或执行其安装器。实际默认 fresh 打包成功后，原生产 CLI 完成 prepare → sign → 生产 authenticate；发布副本与128230821字节 Setup 逐字相同。第二次 prepare 后只翻转复制包的一个字节、长度不变，sign 明确拒绝 `UPDATE_RELEASE_SETUP`，未产生新 envelope 或上传清单。82项原件及另12项静态核验由主持复核，独立复审再次交叉确认。

来源收据是本机源与字节记录，不是密码学 attestation；不能防住控制同一用户及构建环境的程序。复制后的候选仅声称唯一目录与全文件 hash 一致，不保证 readonly/ACL 不可变。测试私钥仅在自有 Git 外目录供离线签名工具使用，未输出正文或写入应用、报告、日志、业务备份。

## 真正主线全门禁

原件目录：`temp/windows-desktop-host-review/final-main-updates-b14ec568-37689a708f494160920bfcc74600247e/`。

| 命令/阶段 | 原生结果 |
| --- | --- |
| frozen install | 0 / 5.832秒 |
| contracts:check | 0 / 86.229秒 |
| pnpm run check | 0 / 581.251秒；五phase 10/18/19/11/9全部成功、缓存均0 |
| E2E build | 0 / 71.479秒 |
| 原245 + 新1 Chromium | 0 / 851.099秒；246成功，0失败/跳过/flaky，246追踪 |
| 最后普通 Web build | 0 / 69.230秒 |

浏览器采用 worker1、retries0、trace on 和原逐项预算。主持核验已将245个原测试的名称、位置、expectedStatus及逐项超时与修复前完整清单逐项比对，全部保持；新增1例独立保留。四个既有 generated evidence 产物保全后逐 Buffer 恢复。`HOST-REVIEW.json` 绑定14份原始日志/收据，整个门禁周期HEAD固定、工作区最终clean、3100/4010端口无遗留。所有此前红记录保留。

## 默认本地主线安装包

原始默认 `pnpm run desktop:package` 实际 native0 / 294.703秒，未使用 `--built` 或 `--staged`；来源收据标为 `fresh-default`，sourceHead精确绑定上述b14主线，sourceClean=true，实际 smoke native0。生成的 Setup/JDLens.exe 本轮未执行。

封存目录：`C:/Users/KAIR/AppData/Local/Temp/JDLens-final-updates-b14ec568-zM8Ma7/`。

| 项目 | 本次实际结果 |
| --- | --- |
| Setup | `JDLens-2.0.0-alpha.0-x64-Setup.exe`，128230813 bytes |
| SHA256 | `15157d2f3247c493ba2baeb11cf58c782b71c5c40fad40a2fc8335791477481a` |
| ASAR | 681571 bytes，4模块、package.json及dist目录共6项闭集；四模块与dist逐字绑定；SHA256 `7b53f6a26284e473dbc77e4cb0e5c41ef39f6f9b84473b20fdf8006d71952dd7` |
| 完整 payload | 4705普通文件，0链接；runtime 4627 payload + 3 metadata，115组件；resources根精确5项 |
| fuse | runAsNode/nodeOptions/inspect/fileProtocolPrivileges=false；asarIntegrity/onlyAsar=true |
| 路径 | 受控既有中文空格安装leaf下最长225，0条达到256；未声称任意自选路径 |
| 秘密模式 | 已知合成业务Key UTF8/UTF16LE匹配0；完整base64私钥PEM的明确有限编码/标签模式匹配0，不保证任意编码检测 |
| Windows身份 | Setup与JDLens.exe实际Get-AuthenticodeSignature均为NotSigned；builder的signing日志不作为签名成功结论 |
| 默认更新配置 | `{"enabled":false}`，未接入真实在线更新源 |

主持逐payload全文件hash、runtime集合及metadata、resources/ASAR闭集、实际fuse、来源与Setup size/SHA256/SHA512核验后，复制到唯一目录并再次逐文件核hash。`STATIC-REVIEW.json`和`payload-index.json`保留在封存目录；原命令、stdout/stderr、签名收据位于 `temp/windows-desktop-host-review/final-package-b14ec568-1e92fec05f5f4b9395057fcc8df942f6/`。原DEP0190 shell参数警告保留，不修改为无警告历史。

独立本次默认制品交叉核对已完成，报告 `default-artifact-b14-crosscheck-2026-10-19T05-37-08.817Z/REPORT.md` SHA256 `274d8e293bea48fc5c24724f14c819eeefed1009a836b87f289defaf5a6c589c`。非作者只读实际默认包，核对来源、编译配置 disabled、Setup/ASAR、完整4630 runtime集合/hash、六项 fuse 及18项许可材料；签名状态交叉核主持实际 OS 收据。未独立解包 Setup 压缩 payload，也未重跑全4705文件秘密扫描；对应结论来自主持实际静态验收。主持完整阅读报告/测具，核22证据原件、34个实际原件读取绑定、11个主持日志/metadata绑定及4630条 runtime 索引，零不一致。收据为 `temp/windows-desktop-host-review/default-artifact-independent-evidence-verified.json`，汇总为 `FINAL-LOCAL-EVIDENCE.json`。**本次默认包有限静态 PASS / REVIEWED**；安装、线上更新和发布未接受。

## 后置验收与外部动作

CU、最终安装包真实安装/覆盖升级、完整实际业务及 Key 保留链继续后置；干净 Windows/无 Node、新用户、真实付费 Provider、云 CI、国内真实域名/CDN下载及可选 Authenticode 正签名身份尚未验收。既有 b264 中间安装版证据保留，不能转作本最终包的安装结论。

实际在线源仍待域名、存储/CDN、频道/正式版本、受信公钥及私钥保管方式确定。客户端签名验证与 Windows 发布者认证分别处理。尚未上传、部署、推送、打 tag 或创建/发布 Release。

产品使用见 [更新说明](UPDATES.md)，离线命令见 [发布工具交付](UPDATES-RELEASE-TOOL-DELIVERY.md)，操作快照见 [集成状态](../prd-v2/INTEGRATION-STATE.md)。
