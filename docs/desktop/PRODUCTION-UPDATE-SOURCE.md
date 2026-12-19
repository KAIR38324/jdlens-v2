# 正式更新源与候选包准备

当前公开预览版为 **2.0.0-alpha.2**，见[alpha.2 发布记录](RELEASE-ALPHA2.md)。2.0.0 候选与旧预览使用不同频道，升级路径见[更新说明](UPDATES.md)。下文保留 alpha.0 的历史来源与有限验收范围，仅适用于当时的制品。

2026-10-21。**新来源4a03c0cb已完成全仓、fresh、签名、真实覆盖/资料保留与旧Key请求接受，并发布Windows 11 x64未签名预览。线上全128232085字节SHA256/SHA512、签名频道和反例已核；首次200下载中断及主持Range补齐边界如实保留。旧c031包及签名仅作历史，永不上传。** 最终证据见[交付记录](RELEASE-CANDIDATE.md)，香港旧测试源见[OSS测试记录](OSS-UPDATE-SOURCE.md)，不重开已闭实现复审。

用户已授权长期签名身份、正式源构建配置、新候选包及受控升级验证。10-21最新goal进一步要求“一直开发到直接发布”：按既定Windows11 x64未签名预览及香港OSS范围完成验收后推进必要Git同步、正式制品/频道发布，替代旧的最终确认等待；保持源仓私有、不购买服务或调用付费Provider。**本次仅指定版本目录及精确alpha.json开放HTTPS GET，桶ACL仍private，无List/写/删授权；c031旧包不分发。**

## 最新修复来源与新制品

精确来源 **4a03c0cb9c7ec2ebf5db3f79aec0ea45c07b46ab / clean**，包含独立审合的连接测试修复及使用说明；保持长期公钥、alpha.0、冻结契约和后端严格校验。功能审查见[连接测试有限复审](CONNECTION-TEST-INTEGRATION-REVIEW.md)，文案26绑定及1项非阻塞发布前直链可用性事项见运营快照；上线前两个直接下载链接必须真实验字节/hash。

| 阶段 | 新来源实际结果 |
| --- | --- |
| `pnpm run check` | native0 /628.100秒；五phase成功10/18/19/11/9，缓存全部0；Web711，API与desktop原完整测试保持 |
| 默认fresh `desktop:package` | native0 /355.605秒；非复用模式，static smoke0、fresh-default/sourceClean=true |
| 静态及封存 | 4705普通文件全hash、0链接、6fuses、6项ASAR、固定长期根均核；合成完整Key/有限完整PEM扫描0；Setup/EXE实际NotSigned |
| 离线prepare/sign/verify | native0/0/0；长期公钥实际认证、签名翻转拒绝、同alpha.0不提示升级；没有上传或执行EXE |

新Setup **128232085 bytes / SHA256 bb722fdb4f58009a23fb86d1a50195c1d4c9610844b17c67b7d0c5795016bf88**。ASAR681873 bytes /c39b31ecbf894632e3c5ac7df1096718a3e68011b18aec7f07da67fdf3b30e35；桌面主模块未改，Web生产资源已重新构建。封存副本 `C:/Users/KAIR/AppData/Local/Temp/JDLens-production-updates-4a03c0cb-vOurCO/`。

新离线目录 `C:/Users/KAIR/.jdlens-release/prepared/alpha0-4a03c0cb-7f43aea713474fd6b8ec34b881548d1d/`，sequence1，频道信封728bytes /SHA256 34a2cabbfd88008a767d96da9836f619b5c3de036c65387ae9c2d25dd0f4e517；2026-10-20T18:28:37.373Z至2026-11-03T18:28:37.373Z。首次未发布频道允许sequence1，不把旧c031签名当作已发布历史；未来在线更新须更高版本和序号。

主仓ignored原件：`production-main-check-4a03c0cb-59e16cfd4a1f418ea032394da82e4483/`、`final-package-4a03c0cb-b542e6f393814ecb9e351afcca5c1c50/`、`production-offline-4a03c0cb-7f43aea713474fd6b8ec34b881548d1d/`；总链 `final-preview-chain-4a03c0cb-458020a2e1e74400b909d25ed2beea96/`，均在 `temp/windows-desktop-host-review/`。从check开始到sign/verify结束HEAD及clean保持，来源冻结已解除。

用户已正常退出，安装前实际0 JDLens/0 listener31873；新版真实覆盖owned c031 leaf native0，32089FSW/0overflow、18进程及旧卸载器捕获，4外部canary与精确注册leaf保留。主持安装后4705payload全hash一致、0links/6fuses/策略正确，仅额外普通卸载器；新的closed合成profile **208文件/24915725bytes逐字节相同、完整合成Key明文0**，没有拿旧184文件基线替代。

新安装版正常启动，实际总览窗口852036及主进程36664/直系31873 owner5608已核；安装EXE实际NotSigned。实际installed settings chunk30771bytes/SHA256 6a57b22d9a3e57331d10a658116e40215a982dfe217a45505f3dbfc82a471f77，真实请求的新版本/probe唯一正控、旧标记0，与封存新源逐字同。

人工问题已由root完成最小必要实际CU替代，用户无需重做：原母版、合成配置、掩码末4 b3e4均在；仅点一次原连接测试，真实返回 **SECURITY_ENDPOINT_BLOCKED / requestId 4eea9c6f-a0cd-43af-af55-4a7a51b70fa3**，无旧VALIDATION_SCHEMA或SECRET_*。已安装程序的受保护Key读取和实际请求已越过旧版本拒绝，回环地址按预期被安全守门阻断，不冒充真实Provider认证/付费成功或完整CU矩阵。首个text-only索引点击缺geometry，刷新截图观察后恢复成功，原失败不抹去。原件 `connection-contract-controlled-upgrade/20261021-023322-cc660159ab654b9e893651ecf6c7c82b/` 的ui-*与startup/installed-static/compiled-settings-request。

已开始将精确新Setup上传至香港桶私有 `updates/releases/2.0.0-alpha.0/`，上传任务初见6%/1进行中；尚未确认上传成功，不能刷新/关闭浏览器。公共Policy仍只HTTPS GET测试前缀，未开放正式目录或上传alpha频道。4个公开使用材料（SHA256SUMS/INSTALL.txt/LICENSE.txt/release.json）已在ignored本机目录准备；未包含本机索引、私钥、业务资料或整个源仓。

## 配置候选

配置提交 `ea114e162d477007babc4ac8d6d203d50a119e50`，起点 `dbd4387a61da150b0c9b1f0f27e0344e09da2e82`；只改 `apps/desktop/update-config.json`。独立复审后已本地合入 main `b082dd50e412a65e7932ba9b9b3d8b959d57d6fe`，未推送。

| 项 | 实际值 |
| --- | --- |
| 开关 | enabled=true |
| 固定 HTTPS base | `https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/` |
| 频道 / 版本 | alpha / 保持 2.0.0-alpha.0 |
| Ed25519 keyId | jdlens-production-20261020 |
| 公钥规范 SPKI PEM SHA256 | 89e48ed752ba75cee2a2e12eb204dbe8eee4bb87153e0beea4a4fb346dc3dd23 |
| 配置文件 SHA256 | 236c9be143b70ead767679cecb914cec2541b62c3018a97c1f0e3db0701e47dd |
| Windows publisherNames | 空；不虚构 Authenticode 发布者 |

这个公钥由新长期私钥生成，未复用 OSS 临时测试根。私钥不在 Git、应用、日志、云端或备份 ZIP 中。客户端旧包须先手动安装一次本轮新包；以后远程更新使用更高的 alpha.N。产品尚未首发，本轮不为配置接入改版本号。

## 本机密钥保管

使用已审 CLI 在 Git 外 `C:/Users/KAIR/.jdlens-release/production-20261020/` 生成签名私钥和公开 PEM；私钥与 DPAPI CurrentUser 备份均设置受保护 ACL，只允许当前 Windows 用户和 SYSTEM。实际解密备份到内存，与原私钥逐字节相同，随后清理数组；没有恢复明文文件或输出私钥正文。

非秘密收据 `temp/windows-desktop-host-review/production-key-metadata-20261020.json`。**DPAPI CurrentUser 绑定当前 Windows 用户，本机恢复验证不等于跨机器灾难恢复；异地或离线独立副本尚未完成。**

## 候选验证

实际生产 `parseConfig`、Ed25519 格式、公钥文件逐字节匹配、main/bootstrap 编译配置及本地 app-update.yml 均核实；该 yml 只有缓存目录配置，不提供远端 feed 覆写。未读取私钥正文进行检查。

| 门禁 | 结果 |
| --- | --- |
| frozen install | native0，锁文件未改 |
| desktop lint / typecheck | native0 / native0 |
| desktop build | native0 |
| desktop test | native0，50 pass / 0 fail / 0 skipped |
| desktop test:contract | native0，2 pass / 0 fail / 0 skipped |

首次在新树直接运行测试时，CLI 测试依赖的 `dist/update-protocol.mjs` 尚未生成，native1；原始失败保留。完成 build 后原50测试全部通过，没有改测试或放宽断言。

原件位于候选树 ignored 目录：

- `temp/production-config-gates-a15af45c6ae04277b45304fc701a74eb/`：lint、typecheck 及首次失败。
- `temp/production-config-build-first-b9c5eea663cb4535b5be82bf1ad3df77/`：build、同50测试、2契约测试。
- `temp/production-config-verification.json`：实际配置及编译核验、每份门禁日志 SHA256；主持已逐份重算匹配。

## 独立配置结论

独立复审为0 Critical/Important/Minor；生产解析及实际编译AST逐字段一致，私钥/备份只检查ACL元数据；旧OSS测试签名正控有效，生产根及改为production keyId均拒绝为 `UPDATE_SIGNATURE`，仅频道反例为 `UPDATE_MANIFEST`。主持全文核报告/测具，20输入绑定及4输出SHA256零异，接受本次**有限配置 PASS / REVIEWED**，不等于软件发布或安装验收。

独立报告 `C:/Users/KAIR/AppData/Local/Temp/JDLens-production-config-review-86fbef40a0244ed08aaa94d17547981a/REPORT.md`，SHA256 `474186ddaa9f6f53a3a3cc19aa594e20f091f59e05fd0a07235032cfa07e25a7`；主持收据 `temp/windows-desktop-host-review/production-config-review-accepted.json`。

## 新主线、默认包与离线签名

实际冻结来源 `c0315c136e5e79f94f7448c741dded8586545666`，从整仓检查到 prepare/sign 完成始终 clean，contracts 未变。只接入固定配置，其他非文档文件与已验 b14 逐字相同；不重复旧246浏览器矩阵。

| 阶段 | 真实结果 |
| --- | --- |
| `pnpm run check` | native0 /545.841秒；lint/typecheck/test/contract/build 10/18/19/11/9成功，五phase缓存全0；Web709、desktop50、API168 |
| 默认 `pnpm run desktop:package` | native0 /321.651秒；非 --built/--staged，真实static smoke0，fresh-default/sourceClean=true |
| 静态及复制封存 | 4705普通文件全hash /0链接、6fuses、6项ASAR闭集、编译长期公钥与固定源一致；合成Key和有限完整PEM扫描0 |
| 生产离线CLI prepare/sign/verify | 原生0/0/0；实际长期私钥签名、公钥认证及文件字节绑定；篡改签名拒绝，同版本不触发升级 |

新 Setup `JDLens-2.0.0-alpha.0-x64-Setup.exe`：128232658 bytes，SHA256 `8a35926a838fcd40367edb44d2a647d21af97387a693beb7ba27a1f185098060`。ASAR 681873 bytes，SHA256 `c39b31ecbf894632e3c5ac7df1096718a3e68011b18aec7f07da67fdf3b30e35`。Setup及程序通过Windows实际查询均为 **NotSigned**；Ed25519来源认证不等于Windows发布者认证。DEP0190原警告保留，未据builder signing日志声称签名成功。

逐hash核对封存副本 `C:/Users/KAIR/AppData/Local/Temp/JDLens-production-updates-c0315c13-sBHZQY/`；这是本地校验副本，不声称同用户不可修改或密码学不可变。

离线发布目录 `C:/Users/KAIR/.jdlens-release/prepared/alpha0-c0315c13-cb34df20291741c2abc2f6d005baddf1/`，含真实EXE、签名alpha频道和上传顺序清单。sequence=1；有效期 `2026-10-20T16:28:26.933Z` 至 `2026-11-03T16:28:26.933Z`，超过有效期需重新准备批准的清单。实际签名信封728 bytes / SHA256 `ef1207fe0740cd602da2336b5aa2f2f0f92e6d5254854472c504c83c524708f5`；翻转签名返回 `UPDATE_SIGNATURE`，当前alpha.0作为已安装版本返回 `UPDATE_VERSION`，下次在线更新须高于alpha.0。

主仓 ignored 原件：

- `temp/windows-desktop-host-review/production-main-check-c0315c13-d628568607004c75a11966a22c66c010/`：真实check原始日志/原生码/首尾HEAD。
- `temp/windows-desktop-host-review/final-package-c0315c13-8546f535f8894849b10ce3d3840c06b6/`：默认package原始日志、静态报告、实际签名状态。
- `temp/windows-desktop-host-review/production-offline-c0315c13-cb34df20291741c2abc2f6d005baddf1/`：CLI prepare/sign原件、纯协议正负验及复制EXE逐hash。

到此只接受本轮新配置、主线门禁和本地静态/离线签名范围；没有执行EXE、在线实际包下载或安装接受。来源冻结已解除，可以提交运营记录。

## 已完成受控覆盖安装，连接测试阻断待修

既有测试leaf与revision3合成profile ownership、原ACL、停止状态已核；旧安装最长225，无长路径缓存，不清理用户资料。新Setup真实覆盖b264原生0，4外部canary保留，32082FSW事件/0overflow、17进程及旧卸载器已捕获。安装4705payload全hash一致，仅额外普通卸载器；6fuses与本地更新策略均通过。升级前后关闭状态的合成profile 184文件/23165477 bytes逐字节相同，完整合成Key明文0。

新EXE真实启动及31873直系子归属已核；首次Hidden启动未显窗，用户指出后通过已安装EXE的已有实例显示恢复为“总览”窗口；CU两次置前失败，停止重试。用户随后确认工作台、原测试母版、合成Provider保留，Key掩码末4与原件相同。这些输入与进程/窗口修正范围逐项保留，不把端口或掩码单独当作完整Key接受。

人工连接测试返回 `VALIDATION_SCHEMA`，requestId `e1da02ca-8c86-4d41-97cd-ac30b9d3be03`。已定位前端发送 `settings-connection-test-v1`，后端只接受 `2.0.0-prompt.1`；不是本轮更新源配置造成，但必须在首发前修复。计划与当前状态见 [连接测试修复计划](../plans/2026-10-21-connection-test-contract-fix.md)及集成快照。c031包/alpha清单暂停发布，不能将合成测试输入当成忽略真实版本错配的理由。

原件 `temp/windows-desktop-host-review/production-controlled-upgrade/20261021-003822-4778d2af037f485a82573ddd0c062cd9/`，45绑定索引 `temp/windows-desktop-host-review/PRODUCTION-SOURCE-EVIDENCE.json`。新修复后需新来源/新包，旧静态或安装范围不移为新包PASS。完整ZIP/PDF、干净VM及线上真实包链仍按现有验收边界，不冒充完成。

云端已有权限只覆盖 `connectivity-test/20261019/*`，不覆盖 `/updates/`。正式源发布前，新包检查可能提示暂不可用，业务工作台仍可使用。正式发布顺序为先获批准、上传不可变安装包、核真实下载字节、最后发布签名频道；本轮不提前执行。
