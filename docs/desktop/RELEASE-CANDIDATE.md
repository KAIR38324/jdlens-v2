# Windows 预览版交付记录

最新已发布版本为 **2.0.0-alpha.1**，见[alpha.1 发布记录](RELEASE-ALPHA1.md)。下文保留 alpha.0 的历史来源与有限验收范围，不把旧包证据移用于新版。

新版 **2.0.0-alpha.2 本地候选已准备，尚未发布**，见[alpha.2候选记录](RELEASE-ALPHA2-CANDIDATE.md)；上传及频道切换等待用户确认。

日期：2026-10-21。**RELEASED：2.0.0-alpha.0 / Windows 11 x64未签名预览**，香港OSS分发与签名alpha频道于2026-10-20T20:12:49.928Z完成主持有限接受。源仓保持私有；全原生矩阵及未测环境不随此变为PASS。代码main b2efdd3已实际推送；本发布记录的最终main-only推送与远端核验收据为ignored `github-preview-final-sync-20261021.json`，实际HEAD以Git/收据为准。

## 唯一制品身份

| 项目 | 实际值 |
| --- | --- |
| 固定构建来源 | `4a03c0cb9c7ec2ebf5db3f79aec0ea45c07b46ab`，构建、打包与签名全程 clean |
| Setup | `JDLens-2.0.0-alpha.0-x64-Setup.exe` |
| 大小 | `128232085` bytes |
| SHA256 | `bb722fdb4f58009a23fb86d1a50195c1d4c9610844b17c67b7d0c5795016bf88` |
| SHA512（Base64） | `ujGhMGcvgkLbw5Sh1Xt6ByBreF3PbhIeoAo0Tf7TG91g0Z2MHuur1cn0W5JT9CGzGK04qXhRQEMlGgEDVRDttQ==` |
| Windows Authenticode | Setup 与已安装 EXE 均实际 `NotSigned`；不承诺 SmartScreen 信誉 |
| 更新配置 | 固定香港 HTTPS `/updates/`、alpha、keyId `jdlens-production-20261020`；配置 SHA256 `236c9be143b70ead767679cecb914cec2541b62c3018a97c1f0e3db0701e47dd` |
| 频道身份 | Ed25519，sequence 1；728 bytes，SHA256 `34a2cabbfd88008a767d96da9836f619b5c3de036c65387ae9c2d25dd0f4e517` |
| 频道有效期 | `2026-10-20T18:28:37.373Z` 至 `2026-11-03T18:28:37.373Z`；后续版本须更高 alpha.N 与 sequence |

离线签名频道不等于 Windows 程序签名。旧 c031 包因连接测试版本错配暂停并永久排除本次分发，不复用其 EXE、校验和或清单。已有本地 `app-v2.0.0-alpha.0` 标签指向历史恢复基线 fe4bbfc，未移动、删除或作为本次制品来源；本次以精确 sourceHead 和公开 release.json 绑定。

## 已完成的接受范围

| 范围 | 实际结果 |
| --- | --- |
| 连接测试修复 | 前端使用真实 API-01 接受的 `2.0.0-prompt.1`；实际前端函数、生成 client、Fastify 与 API-01 两条接受/拒绝回归。独立 2 绿→撤单常量 1 红 1 绿→逐字恢复 2 绿，原生码 0/1/0；主持核 24 原件绑定零异，合 main91e09d8。详见 [连接测试复审](CONNECTION-TEST-INTEGRATION-REVIEW.md) |
| 下载与支持文案 | 独立 0 Critical/Important、1 Minor（发布前精确下载链接待核）；主持 26 绑定零异，合 main4ba2e07。该Minor已由实际安装包完整字节身份及SHA256SUMS精确200/hash证据关闭；首轮中断和主持补齐边界另列 |
| 最终组合门禁 | `pnpm run check` 原生 0 / 628.100 秒，TURBO_FORCE=true，五 phase 成功 10/18/19/11/9、缓存均 0；Web711、API168、desktop50 |
| 最终 fresh 包 | 默认 `pnpm run desktop:package` 原生 0 / 355.605 秒，实际 static smoke0；fresh-default/sourceClean=true，不用 staged 复用结果代替 |
| 资源、安全与离线签名 | 4705 普通文件/0 links、6 fuses、ASAR 闭集及许可；已知完整合成 Key UTF8/UTF16LE 与有限完整私钥 PEM 标记扫描 0。生产 CLI prepare/sign/verify 0/0/0，坏签名 UPDATE_SIGNATURE，同版本 UPDATE_VERSION |
| 真实覆盖安装 | 同一精确新 Setup 覆盖 owned 合成旧实例，NSIS 原生 0；32089 FSW 事件/0 overflow、18 进程、旧卸载器捕获，4 外部 canary 完整、注册 leaf 正确。安装 4705 payload 全 hash 等于封存源，仅额外普通卸载器 |
| 数据保留 | 安装前后关闭的普通合成 profile 208 文件 / 24915725 bytes 逐字节一致，完整测试 Key 明文 0；程序 ACL 保持原样，不处理真实个人资料 |
| 实际启动与原 Key 请求 | 实际安装 EXE 正常显示、工作台原合成母版和 Provider 保留。原保存 Key 的连接测试到达预期 `SECURITY_ENDPOINT_BLOCKED`，requestId `4eea9c6f-a0cd-43af-af55-4a7a51b70fa3`；旧 VALIDATION_SCHEMA/SECRET_* 未出现。测试目标为刻意阻断的回环地址，不声称真实 Provider 认证成功 |

旧 b14 主线 246 Chromium 全绿、SSE/Key/NSIS/更新协议及打印变异等已关闭证据继续按其原范围有效；本轮没有重跑不受影响的完整浏览器矩阵。业务数据仍为本机 Dexie/IndexedDB，Provider Key 采用 safeStorage/DPAPI；不声称全库加密。

## 分发核验（已接受）

目标为[安装包](https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.0/JDLens-2.0.0-alpha.0-x64-Setup.exe)、[SHA256SUMS](https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.0/SHA256SUMS)、同目录 INSTALL.txt/LICENSE.txt/release.json，以及最后切换的 `/updates/channels/alpha.json`。

控制台5个版本文件和最后上传的alpha.json均成功。Bucket/Object ACL私有；最终Policy仅Allow Principal *的oss:GetObject、SecureTransport=true，资源为原测试前缀、唯一releases/2.0.0-alpha.0/*和精确channels/alpha.json，无List/写/删。频道先在私有读状态保存application/json和no-store, no-cache, must-revalidate，再最后开放；Setup为application/octet-stream及public, max-age=31536000, immutable。账号BPA和北京桶未改。

首次实际200整包GET的响应守门通过，但在123501904字节/1362.439秒时aborted，native1原红/partial保留。主持仅用5个严格TLS/206/Content-Range补余4730181字节，在新目录重建全128232085字节，SHA256/SHA512均匹配，原partial hash不变；原生0/60.922秒，主持又独立重算全文件SHA256/SHA512及4小文件逐字节相等。真实UpdateCache正控→末字节变异UPDATE_CACHE→恢复正控。**这是操作员验收补齐，产品仍不提供续传，不把首轮200 GET改PASS，也不称完整Electron SDK在线下载/安装通过。**

频道最后开放后，真实生产fetchEnvelope/长期根认证native0/2.504秒；728字节与准备清单完全相等，坏签名UPDATE_SIGNATURE，实际alpha.0同版UPDATE_VERSION。主持另次匿名读回同字节、核最终Policy/桶private、List及HTTP读实际频道均403，10份原件绑定入PUBLIC-PREVIEW-RELEASE-AUDIT.json。全程无云凭据/Cookie/代理/TLS绕过/重定向，不执行网络下载EXE。

## 明确保留的 NOT RUN

- 无 Node 的干净 Windows VM/新用户、其他操作系统和全平台稳定版验收。
- 真实付费 Provider、真实个人简历/JD、支持邮箱端到端投递与回复时限。
- 完整原生 UI/读屏/键盘缩放/物理打印矩阵，实际 A4/Letter 多页 PDF、合法 2.0/2.1 ZIP 恢复往返等仍按桌面交接的未完成项保留。
- 本轮完整 Electron 应用在线下载至更高版本再安装的全链路；本次版本不能自我升级。既有合成网络/SDK/冷进程证据与本次真实 NSIS 安装分开记录。
- 云 CI、全国运营商/地区下载速度、真实国内 CDN。香港源本机连通性不代表全国性能保证。

长期私钥及本机 DPAPI 备份只在 Git 外；CurrentUser 备份不是跨机灾难恢复。发布密钥的离机恢复演练 NOT RUN。未购买证书、云套餐或新服务。

## 原件位置

仓库 ignored `temp/windows-desktop-host-review/` 保留本机原件，禁止提交日志、构建输出或私钥：

- `final-preview-chain-4a03c0cb-458020a2e1e74400b909d25ed2beea96/`：门禁、fresh 与离线签名。
- `connection-contract-controlled-upgrade/20261021-023322-cc660159ab654b9e893651ecf6c7c82b/`：实际安装、全文件比较、编译请求与 UI 原件。
- `connection-contract-review-accepted.json`、`publication-copy-review-accepted.json`：主持独立复审绑定核验。
- `oss-production-setup-upload-success.txt`：128MB 控制台上传终态。
- `public-preview-network-review/`：19 绑定零异的离线预检、主持测具修正收据；原始失败assets-20261021-run1、新assets-recovery-20261021-run1、channel-20261021-run1、final-channel-readback.json及最终访问反例均保留。根目录PUBLIC-PREVIEW-RELEASE-AUDIT.json绑定10份原件和最终Policy，最终Git同步另留原生码/ls-remote收据。

进一步来源、原红与精确目录见 [正式源记录](PRODUCTION-UPDATE-SOURCE.md) 和 [运营快照](../prd-v2/INTEGRATION-STATE.md)。
