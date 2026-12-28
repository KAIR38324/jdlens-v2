# 数据位置、升级、卸载与故障恢复

适用 `2.0.0-alpha.0`，Windows 11 x64 预览候选。以下描述程序身份与操作步骤；实际安装/覆盖升级的接受结果必须附在最终交付报告，本文不代替实测。

## 程序与资料分开

程序装在安装向导选择的位置。用户资料固定在 Windows 的 `%APPDATA%\JDLens`，通常为 `C:\Users\<用户名>\AppData\Roaming\JDLens`；应用使用持久分区 `persist:jdlens-workbench-v2` 和固定来源 `http://127.0.0.1:31873`。

简历等业务数据仍是 Dexie 管理的 IndexedDB，不是 SQLite，也没有服务器业务副本。Provider 配置/受保护 Key 使用独立秘密库。不要手工改内部数据库文件或 partition；正常用户以应用内 ZIP 导出/导入为恢复方式。

本机服务随应用启动，不需要用户开终端。普通浏览器直接访问固定端口会缺少应用会话，不能作为另一个正常桌面入口。端口冲突不会静默改来源或删除资料。

## 手动覆盖升级

1. 在旧应用确认自动保存成功，导出 ZIP 并查看计数；记下版本。Key 不在 ZIP，确保自己仍能从 Provider 管理账号重新取得/更换 Key。
2. 正常退出旧应用。取得维护者明确交付的新包与校验和，核对后运行安装向导。
3. 使用相同应用身份覆盖安装；安装位置变化不应改变用户资料来源。不要靠删 profile 来“升级”。
4. 打开后对照备份检查名称、数量、内容和关联，查看投递历史、面试资料，并验证 Key。解密失败时重新输入 Key 或删除重建配置，不把密文手工复制到另一 Windows 账户。
5. 确认成功后继续使用；保留升级前备份。在线更新默认未接入；维护者启用后可确认下载、下次启动再确认安装，见[更新说明](UPDATES.md)。不承诺旧版程序能读取将来的新数据格式。

默认卸载只移除程序，不删除 `%APPDATA%\JDLens`。同一 Windows 用户重新安装应继续使用原 profile；此行为需在最终包的卸载/重装验收中确认。若要主动清空业务数据，先备份，再在应用内输入明确确认词；Provider/Key 另在设置中删除。

## 常见错误

以下仅列启动页与 AI 设置中实际显示的有限代码：`DESKTOP_*` 出现在启动页，`SECRET_*` 出现在 AI 设置。当前启动失败页提供说明；恢复动作是关闭后重新打开，不假设存在页面内一键重试按钮。

| 代码 | 可以怎样处理 |
| --- | --- |
| `DESKTOP_PORT_IN_USE` | 31873 被占用。确认占用者，正常关闭自己认识的应用后重开；不要按端口杀未知进程或删资料。 |
| `DESKTOP_RESOURCES_MISSING` | 安装资源缺失/校验失败。保留 profile 与 ZIP，核对安装包来源/哈希后重新安装，不下载零散 DLL 或关闭防护。 |
| `DESKTOP_PRELOAD_FAILED` | Key 保护桥未加载，应用拒绝进入工作台。关闭后重开，持续失败则用完整可信安装包重装。 |
| `DESKTOP_START_TIMEOUT` | 内置服务未按时就绪。关闭后重开；持续失败保留错误码与版本交反馈，不自动清库。 |
| `DESKTOP_SERVICE_EXITED` / `DESKTOP_START_FAILED` | 自有服务退出或其他启动失败。正常退出重开；保留资料，必要时重新安装。 |
| `SECRET_PROTECTION_UNAVAILABLE` / `SECRET_ENCRYPT_FAILED` | 未能完成 Key 保护/旧明文迁移。新写入不回退明文；旧记录保留。重启后重试、重新输入或删除配置。 |
| `SECRET_DECRYPT_FAILED` / `SECRET_INPUT_INVALID` | 保护格式、密文或输入不可用。重新输入有效 Key，或删除配置重建；非 AI 功能可继续。 |

资料看似空白时，先确认是原 Windows 用户、原 JDLens 应用及原网页来源；勿创建新 origin/切换端口来找库。网页迁移使用 [ZIP 流程](MIGRATION.md)。配额或保存失败时保留编辑窗口和原备份，按界面重试/清理提示处理，未显示保存成功前不认定已落盘。

普通问题请提交到 [Issues](https://github.com/KAIR38324/jdlens-v2/issues)，安全漏洞请[私下报告](https://github.com/KAIR38324/jdlens-v2/security/advisories/new)。按[安全政策](../../SECURITY.md)提供版本、错误码和脱敏复现步骤。请勿发送密钥、完整 Provider URL、简历正文、用户目录或完整备份。
