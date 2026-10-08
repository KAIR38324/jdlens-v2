# 扩展真实加载权限反例

日期2026-10-08；main Web/extension生产基线未变，当前记录点 `8c15d59`。测试-only脚本 `apps/web/scripts/full-qa-extension-smoke.mts` 加载真实WXT `.output/chrome-mv3` 到独立临时Chromium持久上下文，不使用扩展API mock、不访问用户浏览器profile/外站。

命令 `pnpm --filter @jdlens/web exec node --experimental-strip-types scripts/full-qa-extension-smoke.mts` 两次exit1。真实MV3 service worker启动、popup呈现“抓取”；产物和运行时permissions均为activeTab/scripting/storage；实际chrome.alarms不存在、alarms为空，启动清理alarm断言红。构建audit全绿不能验证API运行可用性。

**QA1-A08 / ARCH-EXT-01 / A / 开放**：background启动代码先用alarms.get/create再sweep，缺权限使其在sweep前拒绝；顶层onAlarm注册亦无guard。批准的F08 ADR §4.8/§5明确承诺启动立即清除及定时物理清除过期正文，这是隐私/核心过期清理故障。尚未运行等待过期正文的完整真实交接链，不能冒称已验证每条扩展功能。

依据[Chrome alarms官方权限要求](https://developer.chrome.com/docs/extensions/reference/api/alarms)，alarms权限为使用该API的必要条件。[Playwright官方扩展方法](https://playwright.dev/docs/chrome-extensions)要求Chromium持久上下文，脚本按该方法实装真实产物。

集成负责人批准最小本地修复方向：在运行时必需权限清单、构建audit与对应ADR中一致声明alarms，仅为既有TTL清理提供必要能力；不得增加tabs/history或静态host采集权限，不改冻结CapturePayload/ExtensionHandoff。不需要CCR（HTTP/实体契约不变）。生产修复必须不同于本脚本作者，并补实际alarm注册与过期正文清除正例。Chrome/Edge稳定版人工安装、权限弹窗和外站抓取仍另列NOT RUN；不据Chromium实装宣布完整T23通过。

进一步实际损害取证：脚本用冻结Schema先校验合法已过期handoff，写入真实扩展chrome.storage.local，然后关闭浏览器并从同一任务新建profile重启。仅轮询读取存储，不发送list/resolve等会触发手工sweep的消息；原rawText持续存在，5秒启动立即清理断言红、exit1。刷新扩展等待serviceworker事件的首个尝试超时为探针生命周期错误，随后改为真实浏览器重启排除该误差；不计首个尝试为产品证据。最新命令为 `pnpm --filter @jdlens/api exec tsx ../../apps/web/scripts/full-qa-extension-smoke.mts`（Node strip-types不能解析工作区TS内的.js导入，因此该加载失败也不算产品故障）。任务临时profile删除前校验绝对路径位于OS临时目录且有专用前缀，不触碰用户profile。真实过期正文保留已足以把静态观察升级为A类。
