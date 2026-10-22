# Windows 2.0.0-alpha.2 发布记录

2026-10-22：**RELEASED / Windows 11 x64 未签名预览版**。用户在收到具体安装包、配套ZIP及验收范围后明确“发布吧”，授权本批既有香港OSS正式分发、alpha频道切换及必要main同步。源仓保持PRIVATE，未创建Release/tag，未安装覆盖用户程序。

本版加入浏览器扩展桌面配对、职位预览发送、桌面再次确认保存JD，以及16节/12图的离线入门指南。扩展采用解压加载，未上架商店；视频以后补。实现、独立复审、整仓检查、隔离Electron验收和全部NOT RUN详[固定候选记录](RELEASE-ALPHA2-CANDIDATE.md)。

## 固定身份与下载

固定clean构建来源 **6bc030f2472687c7857cc7f488f60e325f9b1dc4**，从封存到离线签名无源码漂移；本轮没有重新打包或签名。之后仅提交运营/发布文档。

- [Windows 安装包](https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.2/JDLens-2.0.0-alpha.2-x64-Setup.exe)：**129123862 bytes**；SHA256 `106d7126754d8ef511ba9dcb2df51d46a62a154c2ec9ce45e56c3f6818536109`。
- [Chrome/Edge 扩展与离线指南 ZIP](https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.2/JDLens-2.0.0-alpha.2-extension-guide.zip)：**750745 bytes**；SHA256 `3811ba81cba4ba8822799c49afafec05d153cf3969ef8e945635dac735762f4f`。完整解压后打开index.html，按步骤加载扩展并与新版桌面配对。
- [SHA256SUMS](https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.2/SHA256SUMS)、同目录INSTALL.txt、LICENSE.txt、release.json均已公开核验。

Setup SHA512 Base64：`TCErkPWUzLdQ+mOG0PWNSOvOcAt1EyCP6ooJMCVqRzrF7N9vENkZfDf2z9J2/zs0n+8Wjj2wYyoKOeY0p4ORgQ==`。Setup/程序实际Authenticode均 **NotSigned**；Ed25519更新认证不是Windows发布者签名，不称稳定版或全平台接受。

## 实际云端验收

六个版本文件上传成功、0失败；仅增加精确 `updates/releases/2.0.0-alpha.2/*` 的HTTPS GetObject资源。政策全文重开核对，原alpha.0/1、测试目录及精确频道资源保留，无匿名List/写/删，Bucket ACL实际仍private。文件保留原Content-Type，版本文件Cache-Control为`public, max-age=31536000, immutable`。

匿名下载验收native0：五个附属文件逐字节等于准备原件；31个严格206 Range/4并发核全部129123862字节，重组落盘后重读SHA256/SHA512均匹配，真实生产响应头guard正控成立。这是发布方完整字节身份核验，**不冒充应用SDK单次下载、产品续传或新版实际安装**。

所有版本文件接受后才替换 `updates/channels/alpha.json`。频道728字节，SHA256 **ef5044c3267612476f2a0bf4063699424b0162cdebdd082e29cdca36056d4ccc**，sequence3、keyId `jdlens-production-20261020`；协议有效期 `2026-10-22T04:00:22.397Z` 至 `2026-11-05T04:00:22.397Z`。实际生产fetchEnvelope/长期根authenticate核验native0，alpha.1接受更高alpha.2、坏签名UPDATE_SIGNATURE、同版本UPDATE_VERSION；线上字节与本地签名精确相同。Content-Type为application/json、Cache-Control为`no-store, no-cache, must-revalidate`，元数据重开核对一致。

浏览器在频道上传后曾关闭，恢复同一普通profile后补设置缓存头；首个频道验证因Cache-Control缺失native1保留，显式保存/重开及真实HTTP后新目录run2转绿，未覆盖原红。早期文件选择器、遮挡链接及过早读取页面等操作失败不作为产品故障或云成功。

匿名List及HTTP读取实际存在的新SHA256SUMS均403/AccessDenied；旧alpha.0/1安装包HEAD200、原Content-Length不变，不称已重新下载核验旧包全部字节。用户可在帮助→检查更新后确认下载，或手动下载安装包；先备份、正常退出再覆盖安装。本次未强制关闭用户程序。

## 证据与保留范围

主仓ignored `temp/windows-desktop-host-review/alpha2-release/`：recovery/preflight/previous-alpha/delivery-bound、assets.native.json/public-assets全文件、channel.native.json/public-channel首红、channel-run2.native.json/public-channel-run2绿、policy-saved/public-access、UI上传/ACL/缓存头原件。主持accept-publication.mjs实际核16份绑定及全部下载字节，生成 **PUBLICATION-ACCEPTANCE.json / RELEASED**；本地准备证据仍在alpha2-preparation，来源/制品不重建。

本版产出EXE真实启动、NSIS覆盖安装/安装前后数据保留、干净Windows VM/无Node新用户、完整原生CU、真实付费Provider/招聘站矩阵、完整应用在线下载更高版后安装、全国网络/CDN等仍NOT RUN。候选隔离development Electron+封存runtime的成功不代替这些项目。

最终普通main-only/no-follow-tags同步及全部73树核验，以alpha2-release/final-git-push.json和final-worktrees.json为准；原3历史dirty保持。若push/ls-remote均0且远端等于实际main、mainclean，本批发布收尾完成，不重推、不重传、不重签。
