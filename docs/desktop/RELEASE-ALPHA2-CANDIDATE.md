# Windows alpha.2 本地发布候选

后续状态：用户已明确批准，本候选于2026-10-22完成发布，见[实际发布记录](RELEASE-ALPHA2.md)。下文保留准备时的身份和验收边界，其中等待确认/未发布表述是当时历史，不重新执行。

2026-10-22：**UNRELEASED / LOCAL CANDIDATE READY**。用户授权推送 main 和准备新版安装包，并明确正式发布前确认。本轮未上传 OSS、未替换 alpha 频道、未创建 Release/tag、未覆盖用户程序。最新已发布版本仍为 [alpha.1](RELEASE-ALPHA1.md)。

本版包含已接受的浏览器扩展桌面交接和离线图文入门：帮助页配对、扩展预览发送、桌面再次确认保存 JD、撤回/去重及过期草稿；指南16节、12张真实合成截图。功能复审及原有负向验收见 [交接与指南复审](../prd-v2/DESKTOP-EXTENSION-ONBOARDING-REVIEW.md)。版本元数据13文件独立只读复核为0 Critical/Important/Minor；冻结业务契约、锁和长期更新根不变。

## 固定来源与交付身份

构建、封存、prepare/sign/verify 全程固定 clean 来源 **6bc030f2472687c7857cc7f488f60e325f9b1dc4**；之后仅补运营文档。默认 fresh-default 打包，未使用 staged 或覆写已发布的同版本包。

| 制品 | 字节数 | SHA256 |
| --- | --- | --- |
| JDLens-2.0.0-alpha.2-x64-Setup.exe | 129123862 | `106d7126754d8ef511ba9dcb2df51d46a62a154c2ec9ce45e56c3f6818536109` |
| JDLens-2.0.0-alpha.2-extension-guide.zip | 750745 | `3811ba81cba4ba8822799c49afafec05d153cf3969ef8e945635dac735762f4f` |
| SHA256SUMS | 208 | `6ff794608bca882949e34e8d0c6e6e957cdfada2f89739f5e676dc3af7b949c7` |
| INSTALL.txt | 1614 | `1f81ba144f0bf77f3432c91d4519e92a4fb12c0003b2218be2d77851aca5850e` |
| LICENSE.txt | 1076 | `8c63e2c841514abf341d86950ff3f7331ed488db1687970cc27edd9b8ab706ae` |
| release.json | 1047 | `f81c1fda4cbe262d84e0e49325befa50ba4ebe73360f87fb931cbfc3b397a08f` |

Setup SHA512 Base64：`TCErkPWUzLdQ+mOG0PWNSOvOcAt1EyCP6ooJMCVqRzrF7N9vENkZfDf2z9J2/zs0n+8Wjj2wYyoKOeY0p4ORgQ==`。Setup 和 win-unpacked/JDLens.exe 实际 Authenticode 均为 **NotSigned**；Ed25519 更新认证不等于 Windows 发布者签名。

本地准备根：`C:/Users/KAIR/.jdlens-release/prepared/alpha2-6bc030f-053d24d9a70a4dc9abc657dfdc51ff4d/`。上述6文件位于 `releases/2.0.0-alpha.2/`，频道文件另在 `channels/alpha.json`。主仓原始 Setup 位于 `apps/desktop/release/`，配套 ZIP 原件位于 `temp/desktop-extension-delivery/JDLens-扩展与入门.zip`；均为 ignored 制品，不入 Git。

## 实际完成的接受范围

| 范围 | 结果及边界 |
| --- | --- |
| 主门禁 | 完整 `pnpm run check` native0；五阶段成功10/18/19/11/9，缓存10/18/18/9/9。首次因5项既有 Web 编辑器5秒超时 native1保留；不改断言或时限，有限并发 Web714绿后完整门禁绿，不把缓存输出说成全部重新运行 |
| Fresh 安装包 | `pnpm run desktop:package` native0，475.657秒；独立生产构建、NSIS `--publish never`、static smoke0、fresh-default/sourceClean=true |
| 封存 | 4981普通文件/0links、全hash复制核对、6fuses及ASAR闭集；已知完整合成Key与有限完整私钥PEM扫描0。ASAR8064079字节，SHA256 `f17906e396a6efeadf825d1051db9eb968dd401e6980a81f2cdda879bd8e9ad7` |
| 独立包身份复核 | 只读实际Setup/ASAR/gateway及指南源身份、公钥根/锁/配置核对，0 Critical/Important/Minor；不等于独立实际安装或全原生CU |
| 隔离 Electron 自动化 | development Electron + 真实生产 bootstrap/preload/gateway + 封存包内 runtime；没有假bridge。实际配对、保存、终态重复不新增、取消不入库、指南12图及返回、关闭重启后原JD/配对仍在、配对文件不含明文能力Key均通过，native0。全合成资料，隔离home/profile，无付费AI；不是运行产出的fused EXE或NSIS |
| 扩展与离线指南 | Chrome/Edge fresh构建及权限/CSP/产物审计0；新ZIP37文件、12图，manifest版本alpha.2；file离线/锚点/390px/打印/ZIP身份/零HTTP检查native0 |
| 更新材料 | 生产CLI prepare/sign/离线verify均native0；alpha.1接受alpha.2，坏签名UPDATE_SIGNATURE、同版本UPDATE_VERSION，逐字hash核2个上传清单文件；验证无网络、无EXE执行 |

旧封存测具将历史受控95字符安装leaf下的最大路径观测225当作断言，新包实测227触发native1，原记录不改。独立有限复核确认225并非PRD/TRD产品预算；新alpha.2测具只更新本版精确观测为227，原“路径达到256的文件数必须为0”保护及其余断言不动。真实95字符、含中文和空格的隔离leaf下，最长文件普通路径复制/读回hash一致，没有使用扩展路径前缀。新封存native0，未重建安装包；这不证明任意长度安装路径可用。

## 签名频道及后续发布边界

离线 alpha.json 为728字节，SHA256 **ef5044c3267612476f2a0bf4063699424b0162cdebdd082e29cdca36056d4ccc**；keyId `jdlens-production-20261020`、sequence3。有效期 `2026-10-22T04:00:22.397Z` 至 `2026-11-05T04:00:22.397Z`。`publishedAt` 是协议内准备时间，**不表示已经上线**。长期公钥、香港源配置未改；私钥仅由现有CLI从Git外文件使用，没有输出正文。

用户确认后，才允许把6个版本文件上传到既有香港桶的新 `updates/releases/2.0.0-alpha.2/`，最小扩展该目录的HTTPS GET政策，核下载身份后最后替换 `updates/channels/alpha.json`。保留旧版本、桶private、不开放List/写/删，不公开源仓。发布前重新核有效期；计划中的alpha.2下载URL目前不宣称可用。配套ZIP是扩展与指南，不是桌面Setup；未来用户仍按“提示新版本、确认后下载安装”更新。

## 明确保留的 NOT RUN

新版产出EXE实际启动、alpha.2 NSIS真实覆盖安装/安装前后数据保留、干净Windows VM/无Node新用户、完整原生CU/读屏/缩放/打印、真实付费Provider、真实招聘站矩阵、完整应用在线更高版下载后安装、云CI、全国网络/CDN均未在本轮执行。旧版证据保持原范围，不移记本版PASS。关键视频按用户选择后补。

## 证据与恢复

主仓 ignored `temp/windows-desktop-host-review/alpha2-preparation/`：`check*.log/.native.json`、`web-bounded.*`、`build2/`（fresh包0、旧seal1、路径分析/真实读写）、`build3/`（resume-bindings、seal/prepare/sign/verify全0、NotSigned）、`electron-handoff-*`、`extension-build.*`、`guide-*`、`LOCAL-DELIVERY.json`。失败原件保留，build3绑定复用build2同一fresh包，未把package记为重跑。

独立身份原件在OS temp `JDLens-alpha2-identity-431fce455b9848588e8f2fad0003517d/`：identity.mjs SHA256 `a7b2d8dd21b4e5a08916142ab45e0aa2036511102117446bb7ea0a6997e873b3`、receipt.json SHA256 `69f0445e36f4a62d060d5d34609346ab174e63542c4fb68a43856dd50c0d5992`。首个测具曾误hash重序列化配置，按生产凭证的原字节口径纠正后0，不是产品修复。

本批普通main-only/no-follow-tags同步已授权，初次push/ls-remote均0、精确a0b328f；最终元数据及运营记录同步结果以 `final-git-push.json` 和实际Git为准。全部73工作树仍只保留原3历史dirty，不清理或复用旧树。**下一步仅等待正式发布确认，不重复已闭验收。**
