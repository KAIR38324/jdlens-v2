# Windows 预览版交付记录

日期：2026-10-21。版本 `2.0.0-alpha.0`，范围为 **Windows 11 x64 未签名预览**，源仓保持私有。主持接受下述有限证据；完整原生界面矩阵和其他未测环境不随此记录变为 PASS。线上全文件SHA256/SHA512与4小文件已核；首次200下载96%中断原红保留，主持Range补齐及缓存变异通过，不声称产品续传或完整SDK单次下载成功。频道待上线；源码 main b2efdd3 已实际推送并核远端一致，最终发布记录随后同步。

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
| 下载与支持文案 | 独立 0 Critical/Important、1 Minor（发布前精确下载链接待核）；主持 26 绑定零异，合 main4ba2e07。该 Minor 必须由真实下载证据关闭，不靠文案声明 |
| 最终组合门禁 | `pnpm run check` 原生 0 / 628.100 秒，TURBO_FORCE=true，五 phase 成功 10/18/19/11/9、缓存均 0；Web711、API168、desktop50 |
| 最终 fresh 包 | 默认 `pnpm run desktop:package` 原生 0 / 355.605 秒，实际 static smoke0；fresh-default/sourceClean=true，不用 staged 复用结果代替 |
| 资源、安全与离线签名 | 4705 普通文件/0 links、6 fuses、ASAR 闭集及许可；已知完整合成 Key UTF8/UTF16LE 与有限完整私钥 PEM 标记扫描 0。生产 CLI prepare/sign/verify 0/0/0，坏签名 UPDATE_SIGNATURE，同版本 UPDATE_VERSION |
| 真实覆盖安装 | 同一精确新 Setup 覆盖 owned 合成旧实例，NSIS 原生 0；32089 FSW 事件/0 overflow、18 进程、旧卸载器捕获，4 外部 canary 完整、注册 leaf 正确。安装 4705 payload 全 hash 等于封存源，仅额外普通卸载器 |
| 数据保留 | 安装前后关闭的普通合成 profile 208 文件 / 24915725 bytes 逐字节一致，完整测试 Key 明文 0；程序 ACL 保持原样，不处理真实个人资料 |
| 实际启动与原 Key 请求 | 实际安装 EXE 正常显示、工作台原合成母版和 Provider 保留。原保存 Key 的连接测试到达预期 `SECURITY_ENDPOINT_BLOCKED`，requestId `4eea9c6f-a0cd-43af-af55-4a7a51b70fa3`；旧 VALIDATION_SCHEMA/SECRET_* 未出现。测试目标为刻意阻断的回环地址，不声称真实 Provider 认证成功 |

旧 b14 主线 246 Chromium 全绿、SSE/Key/NSIS/更新协议及打印变异等已关闭证据继续按其原范围有效；本轮没有重跑不受影响的完整浏览器矩阵。业务数据仍为本机 Dexie/IndexedDB，Provider Key 采用 safeStorage/DPAPI；不声称全库加密。

## 分发核验（执行中）

目标为[安装包](https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.0/JDLens-2.0.0-alpha.0-x64-Setup.exe)、[SHA256SUMS](https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.0/SHA256SUMS)、同目录 INSTALL.txt/LICENSE.txt/release.json，以及最后切换的 `/updates/channels/alpha.json`。

控制台 5 个文件上传成功，Object ACL 私有。已保存的限定政策只允许原测试前缀及此版本目录的 HTTPS GetObject；频道路径暂不公开，待私有配置完元数据再最后开放。不授权 List/写/删除，Bucket ACL 已重开核 private，不改北京桶或账号 BPA。实际 HTTPS 校验和 200/101 bytes/hash 正确，匿名 List、HTTP 读该存在文件、前缀外随机不存在 GET、新随机零字节 PUT 均 403/AccessDenied；不存在路径反例不冒充已有私有对象拒读。完整安装包下载尚在进行，未提前接受下载身份或频道。

发布顺序：完整匿名下载实际 128MB Setup、SHA256/SHA512 与生产响应/缓存守门验证；四小文件逐字节验证；最后发布频道、核精确字节/长期根/坏签名拒绝/同版不升级；再核 Git main 同步。测试工具的低版本 `0.0.0-0` 仅用于协议认证，不冒充已安装 alpha.0 的真实升级。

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
- `public-preview-network-review/`：19 绑定零异的离线预检、主持测具修正收据；实际线上原件待追加。

进一步来源、原红与精确目录见 [正式源记录](PRODUCTION-UPDATE-SOURCE.md) 和 [运营快照](../prd-v2/INTEGRATION-STATE.md)。
