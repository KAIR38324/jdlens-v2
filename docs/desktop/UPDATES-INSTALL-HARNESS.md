# 隔离更新安装：待 root 审的有限测具

本方案和两个脚本只提供安全前置，不是完整安装执行器。真实 NSIS、工作台 Electron 草稿/运行任务及 CU 均 **NOT RUN**；用户已要求后置。`smoke-updates.mjs --preflight` 只核当前干净源、disabled配置和SDK版本，打印新的test-only身份及拟议路径，不创建目录/启动应用或安装器/联网；只调用Git只读子命令。`smoke-update-nsis.ps1 -FixturePlan <固定JSON>` 只读核已有自有Temp路径、两份制品size/SHA256/SHA512、自有进程为0和三个保留端口空闲；它没有安装/清理/提权/registry写模式。不应把返回的前置结果当作运行授权。

## 固定身份和复制体

只在新建、干净、可追溯的隔离构建副本中使用相同生产更新实现；正式树/版本不动。token为32位小写hex，由前置脚本打印后固定保存在证据，不复用其他会话身份。

| 项目 | 固定test-only值 |
| --- | --- |
| appId | `io.jdlens.desktop.update-test.<token>` |
| PRODUCT_NAME | `JDLens Update Harness <token>` |
| partition | `persist:jdlens-update-test-<token>` |
| cacheDirName | `JDLens-update-test-<token>-cache` |
| Temp复制体根 / 外置证据根 | `JDLens-ut-<token前8位>` / `JDLens-ue-<token前8位>`，分别位于普通OS Temp下 |
| 安装root / leaf | 复制体根下 `安装 根` / `JDLens`；证据根始终在安装root外 |
| 旧 / 新版本和频道 | `2.0.0-update-test.1` / `2.0.0-update-test.2`，`update-test`；不作正式version bump |

需root逐项审的有限patch仅允许**测试副本身份/版本常量**：root及desktop package版本、builder appId/productName、`src/paths.ts` 的 APP_ID/PRODUCT_NAME/PARTITION、`manifest.ts` 的固定appId（type与runtime）及cacheDirName、`cache.ts` 的同名固定cache leaf。profileDirectory仍由PRODUCT_NAME派生，因此落在独立的 `app.getPath('appData')/<test PRODUCT_NAME>`，不能靠APPDATA变量猜隔离。默认端口仍31873，必须由root确认已无正式应用；不新增生产profile/URL开关。所有前后source hash、有限patch与新Git HEAD必须封存；不能声称测试字节与正式包完全相同。

root需从实际builder输出推导唯一NSIS GUID，复核与test appId绑定；仅快照/检查该键在 HKCU/HKLM、Registry32/Registry64 四视图及其卸载上下文，拒指向任何正式leaf。当前前置脚本**不验证GUID绑定**，输出明确提示；因此不能作为直接运行安装器的工具。隔离profile/cache/registry AppGUID、生产profile metadata未变与自有外部canary，均需root在执行器中补全验证。

## FixturePlan 前置输入

JSON不超过32KiB，`format: jdlens-update-nsis-preflight/v1`，带前置打印的token/sourceHead/fixtureRoot/evidenceRoot/appId/productName/partition/cacheDirName/installationRoot/installationLeaf，另有 `old` / `new`，各含 `version,path,bytes,sha256,sha512`。包名固定 `JDLens-<version>-x64-Setup.exe`，包位于复制体根内；SHA512为base64，SHA256为小写hex。目录/文件及每个父路径不得reparse；不自动创建缺失路径，不推断或挑选包，不读取profile内容/Key。

这些字段由root核真实新构建与原件产生；不存在制品时保持NOT RUN。当前不附假安装包/伪provenance来使前置全绿，脚本语法验证不等于其制品正控制。

## root 后续授权顺序

1. 审全部test-only patch/实际GUID/四视图与外置证据；所有普通路径和0自有进程/31873空闲。保留root/sibling/leaf旁外部canary与内部预期可删除canary，逐hash；未知进程不终止。测试副本的构建、真实EXE和profile仍由root独占。
2. 两版本各自fresh默认package、static smoke/fuses/ASAR/full资源hash/路径预算，记录其区别于正式alpha.0。生成ephemeral Ed25519测试key（Git外）并通过本地CLI真实prepare/sign/authenticate；它不是生产key。默认disabled正式包不能硬当作enabled发布正控制。
3. 真端到端下载需要符合固定HTTPS/无端口/默认TLS的测试源。未具备真实可达源时保持NOT RUN；不得在正式包加入忽略证书错误、任意URL或localhost端口开关。port0/临时CA的无窗SDK探针是另一层测试，不冒充该真实安装链。
4. root审后方可执行旧test版NSIS，正常工作台写纯合成业务/草稿/任务与safeStorage测试Key；只记录合成关系/元数据，验证更新中编辑/保存/任务不受干扰。下载确认、普通关闭0安装、稍后、再开确认、SDK离线恢复、fullNSIS、实际native与新版hash/版本/关系/Key保留逐项留证。
5. 坏缓存/旧/跨channel/取消/错误权限等反例，外部canary与正式profile metadata不变；安装后全文件集合/hash/fuses/ASAR和native退出码另核。没有真实有效正控制就不记整组通过。执行器不能递归清理未知路径/注册，不放宽TLS/签名/权限，不自动结束正式应用。

root将继续实现/审核真正执行器；当前两脚本的有限前置不会运行任何安装器，未满足的注册与资料保留门槛原样保留。最后只有root能在固定最终组合SHA给出集成接受；推送和正式发布前仍须用户确认。
