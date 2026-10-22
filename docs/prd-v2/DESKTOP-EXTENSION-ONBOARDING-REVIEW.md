# 桌面扩展与离线入门有限集成复审

日期：2026-10-22。主持：root。候选：`b82708bab286dcf8058cde0b9e689f009a83c758`（原71cd774仅补指南返回链接），基线：`c7ea6655e2f1b37399e4a6c876d9db042040fc85`。**PASS / REVIEWED / LOCAL FEATURE-COMPLETE**，已本地合入 `f6e4a867a01aabee9bb7533b9630064986ca271d`，合后门禁及关键浏览器流程通过。不是新安装包或正式发布结论。

## 交付范围

- Windows 帮助页一次配对，扩展主动采集、预览后发送；桌面再次确认保存 JD。保持原 Web 交接，不自动中断编辑。
- 凭据只能投递/撤回本扩展草稿，不能访问工作台、API 或管理接口。桌面持久化 hash/origin，正文限量内存十分钟；扩展失败发件箱五条/十分钟。保留撤销、取消未知、幂等及过期清理。
- 离线 HTML/CSS 指南：16 节、12 张合成资料截图，覆盖安装、简历、PDF、AI、JD、扩展、匹配、投递、文字面试、备份和更新。帮助入口及含 Chrome/Edge 解压扩展的独立 ZIP，无域名或外部资源要求。视频按用户选择后补。
- 五个提交分离 validation 子入口、desktop、extension、Web 与指南。锁仅增加 desktop 的 workspace 导入；冻结 contracts tree 保持 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。API 业务契约、版本和线上更新源未改。

## 独立复核

首审两项 Important 已关闭：坏配对配置只停扩展、主工作台仍可用，受保护 revoke 可修复；回执丢失后按 captureId 撤回，无确认保留待办，取消先到阻止迟到 capture 复活。

最终独立 `extension_final_review` 只读完整候选 diff 与必要上下文，Critical 0 / Important 0 / Minor 0；以主持门禁成功为合并前提。另核 canonical payload digest、Chrome 显式 sendResponse/return true、native fetch 包装、owner/nonce 拒绝及沿用 JD 回滚，没有扩大旧 Web 协议审计。

独立真实 HTTP 22 项断言 native0，主持已读脚本、重跑 native0，并核两份生产 dist 逐字 hash 相同。原件仅在 OS temp `C:/Users/KAIR/AppData/Local/Temp/JDLens-final-review-6a6b73bfc3c249179c78866bf9c0f2b4/`；`probe.mjs` 没有导入作者测试。覆盖坏配置可用性/重置、客户端销毁 capture 应答后撤回、取消先到、属性逆序、同 ID 正文变异、错误 owner/nonce、扩展读取工作台/API/管理均403、API dispatch0、持久化无正文或原始凭据。

## 作者与浏览器证据

功能树 `temp-extension-runtime-run15.log` native0，收据 `temp/desktop-extension-runtime/receipt.json`：真实 Chromium MV3，普通生产 Next，生产 gateway/inbox；已授权的独立合成 profile 中真实配对、原 popup 文档提取/预览/发送、桌面保存 JD=1、第二条取消、重投无新草稿，以及专用凭据读工作台/API403。popup 用后台标签渲染原文档；renderer 测具注入原 session 并屏蔽 SW。两次桌面确认均使用实际业务存储和保存流程，没有调用付费 AI 或用户资料。

指南 `temp-extension-guide-runtime2.log` native0：本地 file 在浏览器 offline 模式打开，12 图加载、全部锚点有效、CSS 加载、390px 无横向溢出、打印样式生效、HTTP 请求0、ZIP 中 HTML/CSS/图与源逐字一致，Chrome/Edge manifest 权限审计。最终ZIP750745字节、37文件，SHA256 `a1e44f5c5f5bce615cb2ebfd5bfb28aa848149bd14636b09ddf73ed24877f5ae`（取代仅缺返回链接的旧750714B包）。主持已查看桌面/手机指南及关键截图，没有可用配对码或真实 Key。返回链接明确仅应用内使用；独立 reviewer 对此唯一 HTML 差异已定向接受。

首轮整仓 lint/typecheck 通过，test 因扩展既有权限审计及 client 既有 parity 的5秒超时 native1；原红 `temp-extension-root-check.log` 保留。只降低包级测试并发至2重跑，不改断言/超时，native0；桌面56、扩展81、Web714、API168均全过。随后完整 `pnpm run check` native0：五阶段10/18/19/11/9成功，缓存10/18/19/9/9；功能树 `temp-extension-root-check2.log` 及 temp/desktop-extension-runtime 下对应原收据。最后指南单行改动再次离线 native0，精确最终 b82708b 根check3 native0，Web714实跑，五阶段10/18/19/11/9成功。

## 合并后接受

合并前两树clean。合后46交付文件 SHA256 逐字相同，`temp/windows-desktop-host-review/extension-final/source-bindings.json`；冻结 contracts tree 不变。main frozen/offline install native0，主线 `pnpm run check` native0（验证时HEAD f963563），五阶段10/18/19/11/9成功，缓存10/17/19/11/9，主线 Web 生产重建、相同输入测试缓存复用；`main-check.log/.native.json`。此后只改运营文档。

主线 `main-guide.log` native0，离线 ZIP/12图/锚点/手机/打印/零网络再次全过。初次扩展产物身份预检拒绝了缓存覆盖后残留的两个旧 chunk；直接 fresh Chrome/Edge 构建与权限/CSP审计 native0 后，11个 Chrome 文件与已授权合成测试目录逐字相同，`extension-build-bindings.json`。没有修改生产安全规则或另授权限。

主线 `main-runtime.log/.native.json` native0，2026-10-22T01:33:54.411Z：使用主线生产 Next/gateway/inbox，复用已获用户允许且与主线逐字相同的扩展构建目录，重放真实配对、采集发送、保存JD=1、重复不新增、取消及403边界；另实际打开主线指南再点返回链接回帮助页。截图写 ignored temp，不覆盖已提交指南图。测具为作者探针的显式主线导入/临时图目录适配，SHA256 `51b14cf4feb10f542a076171943427237f0be123d81138171d5dc3944e44ebff`；本批完整原生安装边界仍见下文。

独立探针 SHA256 `3f86bebac8405604f06f7d8a24d0bf689f918ee0983216aa002e04e3f45df643`；gateway生产副本 `d26965bdb0061f93af2b7cb6b07cc7c6f1d97809ebc591cf372c179158734f08`、inbox生产副本 `010ad9eb081ff1419c210a1bd3e40e10470336cf39a7edeed6d799ee5a47f8df`。标注候选SHA不单独充当构建证明，结合主持源码审查、独立副本hash、精确候选门禁及主线46文件身份接受。原独立执行收据是工具stdout，未虚构独立receipt文件。

## 尚未运行与发布边界

本次不是已安装 Electron/NSIS、Edge 真实运行、全原生 CU、全真实招聘站或付费 Provider 验收；不把 Chromium/合成桥接验收替代这些范围。原旧版完整 CU 等保留缺项不重开。本批不构建或覆盖已发布同版本 Setup，不改线上频道、不推 GitHub、不上架商店。源码合并后现有用户仍使用 alpha.1；推送及新版本发包由用户另行确认。
