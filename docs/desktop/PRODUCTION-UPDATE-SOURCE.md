# 正式更新源与候选包准备

2026-10-21，本地准备中。香港测试源的实链范围见 [OSS 测试记录](OSS-UPDATE-SOURCE.md)，本轮不重复已经关闭的 updater 实现复审。

用户已授权长期签名身份、正式源构建配置、新候选包及受控升级验证。**正式制品/频道上传、Git push、tag/Release 和购买服务仍待用户确认。** 当前没有正式发布，也没有把云端 `/updates/` 开放下载。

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

## 尚需完成

独立复审为0 Critical/Important/Minor；生产解析及实际编译AST逐字段一致，私钥/备份只检查ACL元数据；旧OSS测试签名正控有效，生产根及改为production keyId均拒绝为 `UPDATE_SIGNATURE`，仅频道反例为 `UPDATE_MANIFEST`。主持全文核报告/测具，20输入绑定及4输出SHA256零异，接受本次**有限配置 PASS / REVIEWED**，不等于软件发布或安装验收。

独立报告 `C:/Users/KAIR/AppData/Local/Temp/JDLens-production-config-review-86fbef40a0244ed08aaa94d17547981a/REPORT.md`，SHA256 `474186ddaa9f6f53a3a3cc19aa594e20f091f59e05fd0a07235032cfa07e25a7`；主持收据 `temp/windows-desktop-host-review/production-config-review-accepted.json`。

真实 main 检查、新默认 fresh 安装包、同一冻结 HEAD 的离线 prepare/sign、最终候选受控覆盖安装与资料/Key 实际保留验证尚未完成。本轮不能沿用旧 disabled 包的静态或安装 PASS。

云端已有权限只覆盖 `connectivity-test/20261019/*`，不覆盖 `/updates/`。正式源发布前，新包检查可能提示暂不可用，业务工作台仍可使用。正式发布顺序为先获批准、上传不可变安装包、核真实下载字节、最后发布签名频道；本轮不提前执行。
