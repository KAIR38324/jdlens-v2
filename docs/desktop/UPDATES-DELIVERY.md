# 确认式远程更新：作者候选与证据

后续主持结论见[本地集成复审与验收记录](UPDATES-INTEGRATION-REVIEW.md)。下文保留作者交付时的候选状态与历史证据；不代表当前待办。

2026-10-19，作者工作树 `codex/windows-desktop-updates`，基线 `4101aee1ab3de44e336f7b8376af24a74d9882ba`。生产实现候选为 `944d4a77057addf4ce86012554dc2798e654daaa`；后续Task9只增加前置测具与文档。冻结 contracts tree 仍为 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。

这是本地作者候选，不是集成 PASS、安装接受或发布记录。当前 `update-config.json` 仍为 disabled，正式产品仍为 `2.0.0-alpha.0`。没有真实域名、生产更新私钥、云账号或上传动作；未推送、打 tag 或发布。用户要求先开发新功能、Computer Use 验收后置；root 要求本阶段在 clean 候选停止，再统一组合、fresh 包装和独立接受。

## 已实现边界

- 主进程原生帮助菜单检查、确认下载、进度和取消；工作台实际打开成功后每24小时至多一次检查。默认取消下载，未配置时不发网。没有新增 Web bridge、DTO、API 或业务数据库。
- 下载完成只提示保存后正常关闭再打开；普通退出不安装，不在活动工作台 quit/relaunch。下次新进程在锁及 ready 后、任何工作台窗口/utility 前捕获已有候选，用公开 SDK 离线缓存流程恢复，再默认“稍后”询问安装。
- 固定构建配置、Ed25519 原始 bytes 签名、有界 canonical envelope、版本/频道/sequence/时间及包全 hash。相同 sequence 绑定原始 manifest SHA256 digest。TLS、完整路径、响应 size 和请求头均限制，禁止重定向和 staging ID。
- SDK 精确 `6.8.10`；保留公开 check/download/version 策略，只用 typed protected Provider 及固定 per-user NSIS spawn 扩展面。无 private cache 字段写入、提权、shell fallback、diff 或工作中安装。
- 独立普通更新缓存闭集、SDK 本地 YAML 前置一致性验证；signed intent 只可清理精确本轮半包，不能获得启动安装资格。异常缓存停用更新，业务资料保留。
- 主 bundle 全部第三方运行依赖内联；builder 显式排除 node_modules，原 ASAR 生产入口闭集不扩大。updater notices/components 在 resources 根，与 Web/API runtime 清单分开。
- 默认 fresh package 先使旧 provenance 失效，只有实际 smoke 和 fuses 全部成功后才生成固定 schema；`--staged` 不生成来源收据。它是本机来源/字节记录，不能防住控制同一用户/构建环境的攻击者，不是密码学 attestation。

## 提交与责任

| 提交 | 内容 |
| --- | --- |
| `6aa210e` | 精确 SDK 运行依赖及唯一根 lock 增量；未升级既有依赖 |
| `b9da3ba`、`dfc8d4f` | 签名/配置/重放；随后修纯 SPKI 和 outer 重复字段 |
| `5c12505` | 有界 TLS transport、公开 session guard、immutable Provider |
| `b6b5df2`、`f8eb786` | canonical cache、冷恢复、签名半包 intent |
| `2b62a28` | 启动状态机及固定安装交接 |
| `8f19b16`、`80395cf` | 原生菜单、自动检查、before-quit 所有权初始化 |
| `c3992a7` | 只抑制 PowerShell progress；真实错误/stderr/非 Valid 仍拒绝 |
| `5b17549` | bundle/notices/ASAR 守卫与 package provenance producer |
| `cc5501a` | 使用、隐私、许可、失败恢复与分发中文文档 |
| `944d4a7` | Windows混合大小写Git环境过滤与真实临时Git仓库反例 |

Task7 离线发布 CLI 已由 root 转交另一作者；本分支不含其交付、不合并其源码。root 另有 Web 产品版本读取修复，也未由本作者改写。main、INTEGRATION-STATE、正式安装目录/profile/31873、真正 main 全 check/browser/fresh package 及外部动作继续由 root 独占。

## 作者门禁原件

命令 cwd 为本工作树根。普通作者门禁 Node 为 **24.19.0**，pnpm 为 **10.5.2**；真实无窗开发 Electron 为 **44.8.0 / 内嵌 Node 24.22.0**。不把这两个 Node 版本合并描述。安装依赖的 frozen 命令在早期使用本机 Node 25.6.1，原件保留，其后门禁明确改用固定 Node24。

`temp/desktop-update-author/commands.jsonl` 逐项记录参数、起止UTC、原生码、日志 bytes/SHA256；每次使用新文件，不覆盖红日志。以下五项在 Task8 已写入工作目录、尚未提交时执行；字节随后提交为 `5b17549`。当时主进程代码为 `80395cf`；之后仅 `c3992a7` 一行 progress 修复，另跑定向 install/lint/type，未把旧五项伪称全部在最终 SHA 重新执行。

| 命令 | 原生结果 | 日志 SHA256 |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | 0，日志 `updater-frozen.log` | `52fac563db1e0ae10092bde51c43073f5aa9b35dca3ecf9153cea4d251c45600` |
| desktop lint | 0，`author-lint.log` | `51a161b8027db7462348f635be374e716a95da2b5e47a2a2a0278696cfade648` |
| desktop typecheck | 0，`author-type.log` | `e37a569458ae849f6a3b6505efe7c092af341e278daa8411bf92350dbf32d1cf` |
| desktop test | 0，36/36，无 skip/cancel；`author-test.log` | `bc31f6dd83cbbdf727266ff59afa8ba25750dab069f52f017f7867e7d74efebf` |
| desktop test:contract | 0，2/2；`author-contract.log` | `4ed9d84a09e045ecaca49a425ca9d1833fc4657306fa75005ec543bb003f5c2c` |
| desktop build | 0，`author-build.log` | `39b1a6173649eb470172ce421d293172c159eab9d11abd40d9c4a247e232c573` |

36 个测试包括原有18个与新增18个更新测试；多个反例包含在单个测试中，不能把循环断言数冒称独立测试数。五项不是整个仓库 `pnpm run check`，2项 contract 不是根冻结契约正式接受。生产未修改 contracts/API/Web/local-data/domain/client/CSP/preload/fuses 或业务数据。

`c3992a7` 后 `signature-install.log` 1/1、`signature-lint.log`、`signature-type.log` 均原生0。真实两个 PowerShell 新进程查询同一7字节非PE文件：原 stderr596字节 CLIXML → 修后0字节，stdout 同 SHA、状态仍 UnknownError，均拒绝。原件 `signature-progress/receipt.json` SHA256 `a40babbdc284d2e305dd8b8dc92865bf6375e6add3ec1925c74070d8a77c8825`。未执行该文件，没有有效 publisher 签名正控制，不称 Windows 身份验证成功。

root对producer实际发现P2：Windows混合 `GiT_DIR/GiT_WORK_TREE` 可使原 `startsWith('GIT_')` 查询另一工作树。作者用两个真实自有Temp干净Git仓库重放：原clean正控成功，混合redirect原断言真红/native1；`944d4a7`仅把局部复制env过滤改为 `/^GIT_/iu`，不改caller/global env。原断言2/2绿/native0，lint/type均0。`provenance-case-red.log` SHA256 `4aa958c6a041f86cd5a9ca7e285e2fb396a825890420a2c23afb1437375e8eef`；green SHA256 `22608a40ff723d3ff30bc5fad32946b6a9e7b9ca40df9e1fa9c94ca35538c507`。该新测试使当前源码测试数为37；前表原36仍按当时事实保留。

## G1–G8 的实际覆盖和限度

| 组 | 作者已做 | 尚未覆盖的接受范围 |
| --- | --- | --- |
| G1 签名/解析 | ephemeral Ed25519 正控制、改字节/错 key/超限/重复/时间/纯SPKI等真实 crypto/schema 反例；产品红修复单独保留 | root 的固定候选独立变异结论另行记录 |
| G2 包身份 | 实际 WindowsFS fullhash、同长改包、路径/metadata/额外文件/links 闭集；真实 SDK 产生并重验元数据 | 最终包真实 PE/全 NSIS/签名身份、实际安装后全资源 |
| G3 网络/路径 | port0 Node HTTPS 有效/坏证书/30x/超限；真实 Electron SDK 单次下载，敏感头清除及0 staging ID | 正式国内域名/CDN/真实网络链、独立 wire 变异结论 |
| G4 版本/顺序 | raw digest 水位、旧/同版本、cross-channel、size/hash、downgrade=false；真实 SDK check 正控制 | 真两版本安装后的行为及最终 CLI 集成 |
| G5 故障恢复 | 真实 SDK 三进程冷热恢复；缺/坏包在 SDK 前拒；cancel/late、签名半包重试与未知文件保全 | 物理磁盘满、真实安装失败/重启/正式用户资料 |
| G6 并发执行 | controller 连点/late 和一次启动资格；真实 Electron spawn 时序；有限注入 EACCES/UNKNOWN/ENOENT 均0 quit/elevate/shell | 真实 OS EACCES/UNKNOWN、杀毒/权限策略、NSIS运行时失败 |
| G7 活动工作台 | 状态机中下载0 apply、close0安装；稍后继续、新进程才安装、自动检查24h；菜单无工作中重启入口 | 用户原样 UI、实际编辑保存/任务/完整业务资料、普通关闭整链 |
| G8 真NSIS保留 | **NOT RUN** | root 审隔离 identity/注册/路径/端口及两真版本测具后执行；业务关系/保护Key/备份保留逐项验 |

“作者已做”不代表整组通过。尤其 G5 未制造磁盘满，G6 的 EACCES/UNKNOWN 为有限同分支注入，G7 的下载测试含受控 SDK download 与 apply，不能替代真实工作台行为；真实网络/缓存证据在下一节分开列明。

## 真实无窗探针

1. D0：`temp/desktop-update-author/d0-spawn/attempt-2026-10-19T03-00-53-175Z/`。4个实际 Electron helper 均退出0，windows/utility/服务/端口均0。自有不存在 EXE 为 pid undefined + ENOENT，普通 txt 为同步 EFTYPE，SDK 均0 quit；Node exit0/exit7 fixture 均同步取得 pid、SDK正常退出。**pid只证明OS创建，exit7同样交接，不能证明安装成功。** 使用 SDK BaseUpdater 真实流程，fixture-only 假下载元数据明确留在 helper，不进入生产。报告 SHA256 `7f55900b685e62c3d67b80c3e9bf455dac4638a935e756c5fabbd21e7a298b09`；receipt SHA256 `e982bb9361401c1a7e99c42e4e8e379e5cdd3889f202eb4c5bf67cb81fc67f9b`。
2. SDK：`temp/desktop-update-author/sdk-cache/attempt-2026-10-19T03-14-24-900Z/`，固定受测 `f8eb786`。3个新 Electron helper 均退出0：首进程 public check/download 各1、wire1；第二进程 server已关闭、permit始终undefined，public check/download 各1成功，wire0/guard咨询0；第三进程缺包与同长坏包均在 cache.startup 拒绝，SDK调用0。payload仅7字节非执行内容，安装事件0；SDK实际写 metadata，未手填 private installerPath。报告 SHA256 `afeb852565a1d1f8f6cb03f1405ffdab01b4829a3c1f8923309a5474424486af`；receipt SHA256 `d7c7d473e53f38360fcb380750e3f35ef51b4bfa91fcdd1e177d05541ba41079`。
3. 该 SDK helper 的本地端口/CA/forceDevUpdateConfig 只是明确测试 DI；只有精确127.0.0.1+临时DER被定向信任，其他证书恢复默认验证。生产无测试CA/端口/forceDev设置。实际请求仅Host/Connection/Accept；合成 Authorization/Cookie/X-User-Staging-Id 被生产guard清除。整个自有Temp树列名/stat确认 `.updaterId` 为0，活动 Chromium profile 不读取正文/hash；只更新cache全hash。
4. 两探针正常退出后只读 CIM 以自有唯一Temp token核进程0，没有强杀、清理用户目录或读取正式业务资料。SDK helper报告/runner/source/bundle/metafile/实际SDK cache、trace/stdout/stderr/negative copies及artifact-index均保留。

## Bundle、许可与 provenance

精确官方分发审查在 `temp/desktop-remote-update-research/dependency-audit/report.md`，SHA256 `1b008035c636aeea8666c6f83244b26dd278ef53012257540c20d03ada9a2a0a`：17个官方tarball固定SRI匹配，13个已安装同版本包164文件hash0差异。该source审查与实际build metafile相互补充，不能替代真实ASAR。

当前build生成17组件许可闭集，其中15实际bundled；metafile不允许 Electron/Node builtin 以外的裸外部import。实际构建曾先拒 `supports-color@10.2.2` 未记许可，再拒 `lazy-val@1.0.5` 缺LICENSE，红原件完整保留。前者按实际bundle输入补齐；后者经root明确批准：保留原package.json的author/MIT声明、registry/SRI/固定upstream commit与本地notice hash，附明确标为JDLens补充的标准MIT条款。清单 `licenseEvidence='package-metadata+supplemental-notice'`，不伪称上游LICENSE、不发明版权年份或权利人、不作法律保证。最终发行报告仍须单列此有限来源例外。

provenance schema 为 `jdlens-desktop-provenance/v1`：`sourceHead/sourceClean/buildMode/productVersion/lockSha256/updateConfigSha256/setup/asar/runtimeManifestSha256/runtimeComponentsSha256/updaterComponentsSha256/fuses/smoke/builtAtUtc`。路径固定为release的Setup及win-unpacked/resources的原ASAR/runtime/updater组件。package开始删旧receipt，结束再次核HEAD/clean、制品/hash/新生成mtime，原子写新receipt；只有默认fresh链允许生成。实际最终fresh包、该包ASAR集合/fuses/完整许可/hash/中文空格225路径预算和CLI消费均 **NOT RUN**，由root在最终组合SHA执行，不能引用旧b264包作为更新候选证据。

有限父协调门在 `temp/desktop-update-author/provenance-gate/attempt-2026-10-19T03-35-45-635Z/`：精确cc5501的package/producer原样复制到自有干净Git fixture，构建/builder/fuses/smoke子阶段明确替身。smoke替身17→实际父17/旧新receipt均无；移除invalidate→父17但旧receipt留存，原断言native1；绕过smoke→父0、真实producer产生新fixture receipt，原断言native1；build替身19→父19/无receipt。报告SHA256 `b9d6343b25aa146065c2ff68e982c7c870de495465560cc93aea3f29bad3f810`；receipt SHA256 `74af3ea34d87a029b56eb554bac776b21d338b8577ebd21f685d096a0579f185`。该attempt的artifact-index为**227项**；上层另一个410文件索引包含多次attempt/嵌套收据，是不同集合，不混为同一计数。首轮fuse替身日志cwd方法红保留。仅证父脚本顺序/旧收据失效，不是实际包的smoke失败接受；原拷贝producer早于944混合大小写fix，不能将其证据静默改绑新字节。

## 红记录不抹除

最初缺模块/行为红保留在 `sdk/manifest/network/provider/cache/cache-intent/install/controller/menu/local-config/package-guard-red.log` 对应各自文件；名字含green而原生非0的记录仍按失败解释。

- `network-green.log` 为临时X.509 ASN.1 serial/date测具错误，修测具后另建 `network-green-fixed-fixture.log`，没有关闭TLS。
- manifest/transport/startup的初次typecheck及transport lint为真实实现类型/风格错误，分别收口后另留绿；不是无关仓库阻塞。
- `local-config-green.log` 在本机创建文件symlink遇EPERM，改用实际hardlink负例，父目录junction另有真实控制；不称文件symlink动态已验。
- `menu-lint.log` 两个prefer-const真实红，`80395cf`收口；未将之前build成功冒称lint成功。
- D0 preflight路径错误时未启动helper；首份SDK attempt读取活动Chromium profile遇EBUSY、helper88，后两阶段未运行。两份方法红保留，之后新attempt缩小profile证据为列名/stat，不降低更新cache hash。
- pnpm失败时有时在真实断言错误后附加“tsx not found”；同命令随后正常执行，不能把实际产品/测具红归咎于缺tsx。
- 新NSIS前置脚本先在当前PowerShell解析0，随后用实际Windows PowerShell的Parser.ParseFile发现UTF8无BOM中文literal兼容红/native1；`final-powershell-syntax.stdout/stderr.log`保留。`b0d20bc`只把该前置脚本目录名改为ASCII的固定Unicode char构造，并初始化局部hash变量；未改生产。新一轮Node语法、实际Windows PowerShell语法和只读前置均native0，原件 `final-stop-receipt.json`，对应干净源 `b0d20bc17c737a4f1472786e058591910c11f8e0`，SHA256 `652e86940114425b3bc363188241f2d3758c1fbb45f80bbdf32d6f3e77da42d3`。其后仅本报告补记，不将红输出覆盖成绿。

## 后续接受与 STOP

本作者停止生产改动，不生成最终包，不运行NSIS/CU。Task9增加 `smoke-updates.mjs --preflight` 和 `smoke-update-nsis.ps1 -FixturePlan <固定JSON>`，均只有只读前置、没有执行安装模式。前者核clean源/disabled配置/SDK并打印test-only身份方案，不建目录/启动应用或安装器/联网，只调用Git只读子命令；后者只在已有固定制品时核普通路径/hash/0自有进程/端口，不验证实际GUID绑定、不写注册、不触碰profile。脚本语法检查通过；尚无真实test包，后者制品正控制仍NOT RUN。具体逐项限制见 [隔离安装测具](UPDATES-INSTALL-HARNESS.md)，不能把前置当作G8通过。

隔离真安装必须先审临时构建副本的固定APP_ID/PRODUCT_NAME/partition/profile/cache identity、注册GUID/四视图、安装leaf与证据外置，不能仅靠环境变量猜production profile隔离，也不能给正式应用增加任意profile/feed开关。真实业务bundle/草稿/任务的Electron harness仍NOT RUN，controller stub不能替代。root后续将另用独立test-only启用配置/ephemeral公钥和更高版本的干净隔离树，实际fresh package→CLI prepare/sign/authenticate，仅静态不执行EXE；默认disabled正式包不能硬作此正控制，本作者不提前复制树或写配置。

root后续需组合另一作者CLI与主线修复，独立核固定最终SHA，运行真正main全check、完整browser/normalbuild，授权默认fresh package并核实际ASAR/完整hash/fuses/许可/路径及provenance消费；随后再审两版本NSIS和正式UI/同用户合成业务/Key保留。国内真实HTTPS/CDN、生产key保管、频道/版本、可选Authenticode、存储费用与上传权限仍为发布前事项。推送、外部上传和正式发布前必须向用户确认。
