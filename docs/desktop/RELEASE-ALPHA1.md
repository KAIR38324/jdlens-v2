# Windows 2.0.0-alpha.1 发布记录

用户在导航闪烁修复本地接受后明确授权“推送并发包”。本轮已完成公开下载和签名频道验收：**RELEASED / Windows 11 x64未签名预览**。不是稳定版或全平台接受。

## 固定来源与制品

固定clean main来源：`0b539caa631d02ce5d85764b13a83b72f44e8fa9`；导航修复c879c93、版本元数据cbfa49a。五个产品package及五处Web版本/下载文案统一alpha.1，冻结contracts tree仍`a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`，锁和更新根配置不变。有限独立只读复审navigation_flicker_review未发现Critical/Important/Minor问题，未代替云端验收。

Setup：`JDLens-2.0.0-alpha.1-x64-Setup.exe`，128234276 bytes。

- SHA256：`6654019ab19f976e483432866c03f211740d7320de81a7304bb9ff8bd1fa137b`。
- SHA512：`hdWHgcxotP7UbphIf3uosZFLVHbhpUQO2BHFJK7wsOMem6EjK5nZ3CgDN8wzEBZoLewaj6HhpaPsZPQDP+lFRw==`。
- Setup/程序实际Authenticode状态均NotSigned；Ed25519频道签名不是Windows发布者签名。

## 实际验证

| 阶段 | 结果 |
| --- | --- |
| 原始整仓检查 | native1；Web编辑器4项超时，707通过，失败原件保留，未改断言/时限 |
| 有限并发Web复核 | native0，73文件711测试通过；Turbo仅筛Web/concurrency2，未改生产代码或测试配置 |
| 同源根pnpm run check | native0，五阶段10/18/19/11/9成功，缓存10/18/18/9/9；343.972秒，不冒充全无缓存 |
| 默认fresh desktop:package | native0，499.220秒，非staged复用，实际static smoke0和fresh-default/sourceClean身份 |
| 静态封存 | native0，4705普通文件全hash、0链接、六fuses与ASAR闭集、长期根正确；完整已知合成Key/有限完整私钥PEM扫描0 |
| prepare/sign/离线验证 | native0/0/0；来源和Setup全hash绑定、公钥实际认证，坏签名和同版拒绝 |
| 新实际包内导航代码 | 客户端layout无旧opacity0.82效果、preview标记保留；服务端app.html含alpha.1，均绑定资源manifest hash |

此前真实Chromium导航回归原红→绿、40次切换及独立复审见[修复复审](../prd-v2/NAVIGATION-FLICKER-REVIEW.md)。本次包内静态核验不冒充新增原生UI验收。

签名频道sequence2；有效2026-10-21T07:36:29.458Z至2026-11-04T07:36:29.458Z，728bytes/SHA256 `3dc78a4941a28b21903e38ce50bfdd706fc089126afc556c835f8be2239977d0`。离线准备目录`C:/Users/KAIR/.jdlens-release/prepared/alpha1-0b539caa-7e7253e5378a4894ba6bae4c824c80a7/`；封存`C:/Users/KAIR/AppData/Local/Temp/JDLens-production-updates-0b539caa-QOlbxa/`。原件主仓ignored `temp/windows-desktop-host-review/alpha1-release/`，run2/build-receipt.json记录原生码，前次失败未覆盖。

## 分发进展与边界

源仓仍PRIVATE。main-only/no-follow-tags普通推送及ls-remote均native0，远端main实为0b539caa，source-push.json。旧alpha.0目录和频道不覆写为新制品。

首次上传5文件均提示网络异常，悬停详情实际为账号登录超时，不能记成功；用户已回复重新登录，正在恢复浏览器并继续。拟仅向原HTTPS GET政策增加精确alpha.1目录，尚未保存，未切换频道。首轮UI文件扫描/文件选择器及立即读渲染旧值等工具失败保留，不作为产品验收结果。

后续用户在当前独立窗口完成登录并保持打开；实际新目录5文件上传成功、0失败。最终政策只比原件增加精确`updates/releases/2.0.0-alpha.1/*`资源，保留alpha.0和测试目录及精确频道；仍仅HTTPS GET，无匿名List/写/删。Setup实际application/octet-stream、public max-age一年immutable；频道application/json、no-store/no-cache/must-revalidate。初次频道HTTP验证因Cache-Control缺失native1，等待原元数据加载后显式保存、重开及真实HTTP复核转绿，原红保留。

实际匿名网络验收：assets native0，4个附属文件逐字相同；31个严格206 Range、4并发核全部128234276字节，再重读落盘完整文件SHA256/SHA512均匹配，生产响应头guard正控成立。这是发布方完整字节身份核验，**不冒充Electron SDK单次下载、产品续传或新包实际安装**。频道随后替换并真实生产fetchEnvelope/authenticate验证native0，728字节逐字等于离线签名；alpha.0接受更高alpha.1/sequence2，坏签名UPDATE_SIGNATURE、同版UPDATE_VERSION，缓存头正确。匿名List及HTTP读取存在的新SHA256SUMS均403/AccessDenied。

- [安装包](https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.1/JDLens-2.0.0-alpha.1-x64-Setup.exe)
- [SHA256SUMS](https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.1/SHA256SUMS)

最终网络原件：alpha1-release/assets.native.json、public-assets/receipt.json及完整下载文件；channel.native.json/首次失败与channel-run2.native.json、public-channel-run2/receipt.json；policy-saved.json/public-access.json。旧alpha.0制品保持原字节；现有用户自行在帮助→检查更新确认下载，或使用新包手动覆盖。最后发布文档普通main同步以alpha1-release/final-git-push.json的实际push/ls-remote/HEAD收据为准；不重推旧tag，不重打包已接受制品。

alpha.1真实安装/覆盖没有重做；既有alpha.0实际安装/合成资料和Key保留证据不冒充新包安装。完整CU、干净Windows用户/VM、真实付费Provider、完整应用在线下载更高版本后安装、读屏/实际打印/全国网络等仍NOT RUN。用户当前安装程序未被强制关闭或覆盖。
