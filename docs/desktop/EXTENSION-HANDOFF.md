# 桌面扩展交接

本批在现有 F08 Web handoff 旁增加 Windows 桌面目标，不修改冻结 CapturePayload/ExtensionHandoff 或后端 HTTP/SSE 契约。已随[alpha.2预览版](RELEASE-ALPHA2.md)发布；旧alpha.1需更新后使用。

## 使用与分发

用户指南源为 `apps/web/public/guide/index.html`，应用帮助入口可打开；文件夹可直接离线阅读。扩展仍为本地解压加载，不宣称商店上架。维护者构建 Chrome/Edge 包后，可用 `pnpm --filter @jdlens/extension run bundle:guide` 生成含扩展与指南的本地 ZIP；制品 ignored，不进 Git。视频不在本批交付，按用户选择后补。

桌面“帮助 / 隐私 / 版本”生成一次性128-bit配对码，五分钟有效。扩展设置明确请求 loopback host 权限，配对后目标为桌面；保存 Web 配置则切换 Web，原流程保留。配对跨重启，发送时桌面须打开；不自动启动应用或中断编辑。桌面“断开所有扩展”撤销凭据并清除未确认草稿；扩展“清除本浏览器连接”只是本浏览器清理，不替代桌面撤销。

## 本机通道与边界

固定 `127.0.0.1:31873`，外部仅开放 `POST /desktop-extension/pair|capture|cancel`；其它本机工作台与API仍要求原桌面session。外部须带固定格式的扩展origin头；浏览器提供Origin时精确核对。普通网页Origin、预检、错误Host、非JSON和不合法凭据均拒绝。扩展特权fetch可省略Origin，不将其伪称操作系统级调用者认证；本机同用户恶意进程不在完全抵御承诺内。

扩展生成256-bit专用投递凭据，桌面只在稳定profile的 `extension-pairing.json` 存扩展origin及SHA256哈希（最多8条），不存原始凭据、正文或Provider Key。扩展的原始凭据仅限 `chrome.storage.local` trusted contexts，绝非桌面session/API授权；它只能发送或撤回自己待确认草稿，不能读取简历、JD、秘密或调用AI。

收件正文仅在gateway utility内存保留10分钟，最多10条，定时物理清理。受保护renderer管理/预留/终局接口仍走原session。确认页重用既有构建、去重、BusinessGateway及终局失败回滚；传输URL仅含随机handoffId和transport标记。nonce/配对码/正文/凭据不入URL、日志或业务备份。关闭桌面清除未确认内存；已建JD不受影响。

扩展失败发件箱最多5条、10分钟，启动及alarm清除过期正文。captureId幂等重试；同ID改正文拒绝。取消请求按投递凭据绑定captureId；取消先到也写无正文墓碑，防迟到发送复活；已保存JD不回删。响应丢失按未知而非“未发送”提示，撤回无ack则保留待办并引导桌面核对。终局墓碑保留1小时，容量128（不驱逐仍有效重放防线），请求按外部60次/分钟限流。

损坏/不可读的配对配置仅停用扩展通道，主工作台仍可用；受保护帮助页提示重置。原key/资料库不受该重置影响。

## 兼容性与验证

真实MV3测试发现旧Promise-returning onMessage在当前测试Chromium中不回传配置；改用显式sendResponse并返回true，兼容原Web及新桌面。依据 [Chrome消息官方说明](https://developer.chrome.com/docs/extensions/develop/concepts/messaging)，不要求浏览器开启逐步推出的Promise监听能力。

测试入口：桌面 `src/__tests__/extension-inbox.test.ts`、扩展 `test/desktop-delivery.test.ts`、Web `desktop-handoff-client.test.ts`。真实浏览器 probe：先构建desktop/extension及正常生产Web，Web监听3105，再运行 `apps/extension/scripts/desktop-runtime-check.mjs`；固定31873/3106需空闲，不能结束未知进程。probe使用全新浏览器profile和合成简历/职位，不冒充实际安装Electron/NSIS验收。原生host权限提示需用户确认；headless不能当作提示已确认。精确结果、复审和NOT RUN由本批集成记录补充。
