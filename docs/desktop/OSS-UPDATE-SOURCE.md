# 香港 OSS 更新源测试记录

2026-10-19，主仓源 `96d833cfb681372952c9700bd43c20ab825bd41e`。用户授权继续配置更新源、测试上传下载，并要求正式发布前确认。

**测试源的上传、匿名 HTTPS 下载、签名认证及损坏文件拒绝已实测通过。** 本文记录10-19测试时的状态；10-21长期签名身份与客户端固定alpha配置已本地审合，最新候选范围见[正式源准备记录](PRODUCTION-UPDATE-SOURCE.md)。云端正式目录仍未发布，本轮没有上传真正安装包或推送 Git。

## 当前配置

| 项目 | 实际值 |
| --- | --- |
| Bucket | `jdlens-updates-hk-20261019`，中国香港、标准存储、本地冗余 |
| Bucket ACL | `private`，完成后重新只读核实 |
| 账号级阻止公共访问 | 原本关闭，本轮未修改 |
| 本桶阻止公共访问 | 为测试固定匿名下载地址，从开启改为关闭 |
| 唯一公开读取授权 | `connectivity-test/20261019/*` 的 `oss:GetObject`，附加 `acs:SecureTransport=true` |
| 测试更新 base | `https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/connectivity-test/20261019/updater/` |
| 测试频道 / 版本 | `oss-test` / `2.0.0-oss-test.1` |
| 测试时客户端构建配置 | 当时 `apps/desktop/update-config.json` 为 `{"enabled":false}`；当前配置见正式源准备记录 |

策略没有授予匿名列目录、写入或删除权限；既有北京桶未改动。匿名读取需要账号和目标桶两级 BPA 均关闭，ACL 仍可保持私有，由路径策略授权。[阿里云 BPA 规则](https://help.aliyun.com/zh/oss/user-guide/block-public-access/)、[Bucket Policy](https://help.aliyun.com/zh/oss/user-guide/use-bucket-policy-to-grant-permission-to-access-oss/)

共上传5个无用户数据的测试对象，约2 MiB：95字节文本、1 MiB 随机数据，以及更新测试配置、签名清单和1 MiB 合成制品。合成制品虽然使用协议要求的 Setup 文件名，但以 `NOT EXECUTABLE TEST DATA` 开头、没有 PE 头，不能安装。测试公钥仅用于本次独立频道；私钥在生成/签名进程内存中使用，未导出或保存，不能用作长期发布身份。测试清单于 `2026-10-26T08:19:42.875Z` 到期，届时协议应拒绝它，不能当成永久有效源。

## 实际验证

| 验证 | 结果及范围 |
| --- | --- |
| 首次私有读取负控 | 同一已上传文本在授权策略前匿名 GET 返回403 / AccessDenied |
| 基础 HTTPS 下载 | 95字节、1 MiB 两个对象均200，下载副本逐字节和 SHA256 与本地原件一致 |
| Range | 请求0–1023字节，返回206、正确 Content-Range 和1024字节内容；只证明 OSS 能力，不等于应用断点续传验收 |
| 权限负控 | 匿名列目录、测试前缀外随机不存在路径、向测试目录随机新名称零字节 PUT、HTTP读取均403；未创建匿名写入对象 |
| 生产更新协议实链 | 用本地生成的测试公钥及生产 `parseConfig`、`fetchEnvelope`、`authenticate`、下载响应守门，实际获取3个固定测试对象，均200、TLS有效、无Cookie/鉴权/应用代理/重定向/内容压缩 |
| 实际文件校验 | 合成制品大小、SHA256/SHA512一致；独立 Temp 内调用生产 `UpdateCache.verify` 通过 |
| 反例与恢复 | 签名翻转一字节触发 `UPDATE_SIGNATURE`；本地制品同长翻转一字节触发 `UPDATE_CACHE`，恢复原字节后重新通过 |
| 响应元数据 | 最终3个更新测试对象均 `Cache-Control: no-store`；配置和频道为 `application/json`，合成制品为 `application/octet-stream` |

首轮元数据操作虽显示成功，实际下载没有预期缓存头，增强测具明确失败。保留失败收据；重新等待表单回填、核实输入并提交后，实际网络复验原生0，未放宽断言或修改生产代码。基础下载首轮的 Cache-Control 为 null，不能用最终更新测试对象的结果覆盖该历史事实。

当前电脑到香港的两次1 MiB完整下载约9.8秒、11.9秒（另一次收尾失败尝试的传输本身成功）。这是单机、小文件可达性证据；没有测全国运营商、长时间稳定性、实际128 MB安装包或 Electron 下载/安装链。没有执行 Setup/JDLens、修改真实用户资料、使用阿里云长期密钥或购买服务。此前产品安装升级与外部验收仍按[集成记录](UPDATES-INTEGRATION-REVIEW.md)后置。

## 证据与下一步

主仓 ignored `temp/windows-desktop-host-review/OSS-SOURCE-EVIDENCE.json` 绑定测具、上传原件、下载副本、界面快照及首轮失败/最终成功收据。最终协议收据的完成时间为 `2026-10-19T08:33:45.262Z`；生产3模块哈希与准备时一致。独立角色只读检查了测试测具、实际字节、权限快照及最终收据，主持仅接受上述有限测试源结论。

正式接入采用独立 `/updates/` 路径和 `alpha` 频道；长期签名身份、Git外本机保护备份及固定base/受信公钥配置已本地完成，见准备记录。不得复用临时测试公钥、把云端公钥当新的信任根，或把临时签名 URL 直接填进配置（生产协议拒绝 query）。真实包验收完成后，向用户展示具体发布内容并确认，再上传真实不可变制品、核下载哈希、最后更新频道清单。测试目录的公开 GET 授权不覆盖正式目录。

若暂停使用该测试源，可删除本轮唯一测试策略或重新开启本桶 BPA，以关闭匿名读取；保留本地证据。不要修改账号级开关或既有北京桶。
