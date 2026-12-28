# JDLens Windows 预览版说明

公开预览版 `2.0.0-alpha.2` 面向 Windows 11 x64，按当前用户安装，程序未签名。[项目源码](https://github.com/KAIR38324/jdlens-v2)采用 [MIT 许可](../../LICENSE)。安装包通过独立的 HTTPS 渠道分发，功能与当前源码可能有差异。

[下载与校验](../../README.md#windows-预览版使用) · [alpha.2 发布记录](RELEASE-ALPHA2.md) · [早期预览版记录](RELEASE-CANDIDATE.md)

| 需要做什么 | 阅读 |
| --- | --- |
| 安装并生成第一份简历 | [5 分钟上手](QUICKSTART.md) |
| 把网页资料带到桌面 | [ZIP 迁移与备份](MIGRATION.md) |
| 找数据、升级、卸载或处理错误 | [升级与恢复](UPGRADE-RECOVERY.md) |
| 了解哪些内容留本机、哪些会外发 | [隐私边界](PRIVACY.md) |
| 查看预览版范围与未验证项目 | [已知限制](KNOWN-LIMITATIONS.md) |
| 构建、独立验收与发布批准 | [首发检查清单](RELEASE-CHECKLIST.md) |
| 查看实际包的组件和许可 | [第三方许可说明](THIRD-PARTY-NOTICES.md) |
| 检查更新、取消下载与下次启动安装 | [更新说明](UPDATES.md) |

用户不需要 Node、pnpm、数据库或外部 API 服务器即可运行桌面本地功能。内置 Web/API 随应用启动并退出。唯一事实母版和业务数据继续由本机 IndexedDB / Dexie 保存；没有账号或云同步。更新源已固定为香港 HTTPS 地址，提示新版本后由用户确认下载，并在下次启动时再次确认安装。

安装包及校验和见[根目录下载说明](../../README.md#windows-预览版使用)。普通问题请提交到 [Issues](https://github.com/KAIR38324/jdlens-v2/issues)，安全漏洞请[私下报告](https://github.com/KAIR38324/jdlens-v2/security/advisories/new)。仅提供版本、错误码和脱敏复现步骤，详见[安全政策](../../SECURITY.md)。

从工作台「简历」进入「新建自定义简历」，可只勾选母版内容，按原文生成独立版本。无 JD、方向、AI Key 或外网均可使用；方向建议和 AI 表达由用户主动选择，原母版＋JD 逐提案审核流程保持。

安装包、SHA256SUMS及公开安装/许可材料现已分发，完整字节身份与签名频道已核；新包真实覆盖及合成资料/Key保留已接受。完整原生UI、干净VM和真实付费Provider等仍NOT RUN，见[交付记录](RELEASE-CANDIDATE.md)。
