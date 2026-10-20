# Production Update Source Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> 用户已授权自主继续；由主持执行，不重复请求开工或分批确认。合并前使用 requesting-code-review 独立复核，push 和正式发布前再确认。

**Goal:** 准备绑定长期签名身份与香港固定更新源的新 Windows 候选包，完成可自动执行的验证，并把真实安装/人工操作需求明确交给用户。

**Architecture:** 复用已验收 updater、离线发布 CLI、现有无状态本机服务和 Dexie 数据层。本批生产改动仅为桌面编译配置，业务代码、冻结契约及产品版本保持。云端 `/updates/` 正式对象和频道在发布批准前不上传；此前独立测试目录保留。

**Tech Stack:** 既有 Electron/TypeScript、Node 24、pnpm 10.5.2、Ed25519、Windows ACL/DPAPI、阿里云香港 OSS。

---

## Task 1: 隔离与来源

**Files:** 主持维护本计划及 `docs/prd-v2/INTEGRATION-STATE.md`；功能树只改 `apps/desktop/update-config.json` 和限定说明文档。

1. 已恢复 main `dbd4387a61da150b0c9b1f0f27e0344e09da2e82` / clean，contracts tree `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`，68树及3历史dirty不变。保留 recovery JSON。
2. 新功能树 `C:/Users/KAIR/.codex/worktrees/windows-update-production/JDLENS-V2`，分支 `codex/windows-update-production`，起点 dbd4387，由 root 独占；main仅主持记录。旧feature/proof树只读。
3. 执行 `pnpm install --frozen-lockfile`；不升级依赖，不复用/覆盖旧包。来源等于已完整验收源的非文档文件，现有有限测试不弱化。

## Task 2: 长期签名身份及备份

**Files:** 私钥及备份只在 Git 外 `C:/Users/KAIR/.jdlens-release/production-20261020/`；主仓 ignored收据只记路径、公开指纹、ACL和验证结果。

1. 使用现有已审 CLI：`node apps/desktop/scripts/update-release.mjs keygen --out C:/Users/KAIR/.jdlens-release/production-20261020/update-signing.pem`。创建前确认目录新建、普通路径、Git外，不读取或覆盖已有私钥。
2. 复核私钥文件无继承写权、仅当前Windows用户和SYSTEM可访问；不打印私钥、不放argv/环境/日志，不向云端上传。
3. 生成DPAPI CurrentUser保护的备份文件，按同样受限ACL保存；解密到内存逐字节核与原件相同，清理内存引用，不生成明文恢复副本。明确该备份绑定当前Windows账户，不能声称跨机器灾难恢复。
4. 只将规范SPKI公钥嵌入下一任务配置。不得复用已丢弃的测试私钥/公钥，不从远端授予新信任根。

## Task 3: 固定构建配置

**Modify:** 功能树 `apps/desktop/update-config.json`。

```text
enabled = true
httpsBase = https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/
channel = alpha
trustedKeys = [{ id: jdlens-production-20261020, pem: 本轮实际生成的规范公钥 }]
publisherNames = []（当前仍为未签名Windows预览包，不虚构发布者）
```

1. 读取实际 `.pub`，使用生产 `parseConfig` 核严格字段、URL、频道、Ed25519格式；不改运行时覆盖策略。
2. 保持产品 `2.0.0-alpha.0`：这是尚未正式发布候选的更新源接入；未来在线更新使用更高 alpha.N，首包需手动安装一次。各manifest/页面版本本轮不改。
3. 运行 desktop lint/typecheck/test/test:contract/build，验证实际编译主bundle中的固定配置及 `app-update.yml` 不含可覆盖URL或私钥。保留原生码和原始日志。
4. 提交 `feat(desktop): configure signed alpha update source`，候选clean。无需为纯配置新增复写实现的测试；沿用真实解析/构建及原测试。

## Task 4: 独立复审、本地集成、实际新包

**Files:** root 主持报告 `docs/desktop/PRODUCTION-UPDATE-SOURCE.md`、更新说明；原件在主仓 ignored temp。

1. 分配只读独立复审：仅新配置diff、公钥指纹/ACL非秘密收据、生产解析/编译、生产路径与测试路径隔离，不重新审已关闭实现，不接触私钥正文。
2. 主持核diff/冻结契约/源边界，接受后本地合并。运行真实main `pnpm run check`；新配置影响需要新的门禁，但不无故重跑未变化Web全246浏览器矩阵。
3. 记录干净main精确HEAD后冻结源；使用默认 `pnpm run desktop:package` fresh打包（不使用 --built/--staged）。实际static smoke、hash/ASAR配置/许可闭集、NotSigned与来源收据均核实。
4. 在同一冻结源上执行已审CLI `prepare`、`sign`，序号1、有效期不超过31天；离线输出新目录、核公钥匹配、实际包hash与频道签名。保留不上传的正式发布文件和清单供用户审批。
5. 不在prepare/sign前移动HEAD；这些操作完成后再提交主持记录。根测试或打包失败只处理相关原因，不移旧PASS或放宽门禁。

## Task 5: 真实升级与最后审批边界

1. 先核现有受控安装身份、程序leaf、PID+创建时间、31873及合成profile ownership，不能凭旧PID或删除AppData来恢复。
2. 用户最新“继续”允许上轮列出的发布前准备和升级验证；CU完整矩阵仍后置，优先自动化与少量用户人工冒烟。实际运行/替换前确保只作用自有合成实例，未知状态则先完成其余工作并只问必要人工问题。
3. 对最终Setup做本机覆盖安装与业务/Key保留验证，分别记录二进制安装、资料字节/关系、真实Key重启解密、PDF/备份的证据；静态读取或mock不能代替实际结果。缺环境/人工项如实NOT RUN。
4. 本地新包可交付试用；正式文件/频道上传、push、tag/Release、购买服务均不执行。汇总精确包hash、签名状态、源配置、测试结果和剩余项后集中请求相应批准。

## Stop conditions

- 不读旧 JDLENS、真实简历/Provider Key、浏览器私有profile；不输出私钥。
- 不改contracts、业务库或已审源码，不杀未知进程，不清理历史worktree。
- 未获最终批准不正式发布。若只缺人工/外部动作，先把所有不依赖它的工作做完，再DD用户；不把NOT RUN改PASS。
