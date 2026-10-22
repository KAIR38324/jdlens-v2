# Windows alpha.2 local package preparation plan

**Goal:** 推送已接受的桌面扩展/离线指南源码，交付可审的 alpha.2 本地安装包和校验材料，等待用户正式发布确认。

**Architecture:** 使用现有 fresh-default 打包、资源/fuses/ASAR 静态检查、来源凭证和离线更新准备工具，不改变业务、契约或长期更新根。alpha.1 线上制品和频道继续保留。

**Tech Stack:** Existing pnpm/Next/Electron/NSIS/Ed25519 tooling; no new dependency or service.

## Authorization and ownership

2026-10-22 用户明确“推送main，继续准备新版安装包，正式发布前再向我确认”。root 拥有主仓 main 的集成/发布准备写权；原73工作树不复用、不清理。可普通 main-only/no-follow-tags 推送本批源码及准备记录，保持 PRIVATE；不可上传阿里云、替换频道、创建 Release/tag、公开仓库或覆盖用户安装程序。

## 1. Verified source sync

从 d713e2a / clean 恢复，核全部 worktree、远端 main、源仓隐私及提交范围。只推已接受源码和本计划，核 ls-remote 精确一致。原本地功能验收关闭，不重做安全审计。

## 2. Version metadata and bounded review

只将 root、apps/api、desktop、extension、web 五个 package.json 及 Web 五处界面版本/计划下载路径更新到 2.0.0-alpha.2；保留测试 fixture、冻结契约及历史发布记录。同步 README、docs/VERSIONING.md 和 CHANGELOG，区分 alpha.2 候选与已发布 alpha.1。下载 alpha.2 URL 在正式发布前不宣称已可用。锁及长期 update-config 不改。按既有 review 技能进行一次只读元数据差异复核，不重开功能深审。

## 3. Gates and fixed fresh package

精确 clean source 固定后运行 pnpm run check，保留 native code/缓存统计。若旧定时测试资源超时，保留失败并仅限制并发重跑，不改断言/时限。默认 pnpm run desktop:package（不使用 --staged），--publish never；阶段含独立 production Web/API 构建、资源闭集、NSIS、静态 smoke/fuses 和来源凭证。源码冻结直到本地 prepare/sign/verify 完成。

## 4. Concrete artifact acceptance

核 Setup 名称/实际大小/SHA256/SHA512/NotSigned、来源、资源全hash/0links/许可/fuses、包内 gateway 接收通道及指南12图和返回入口。重新构建审计 Chrome/Edge 并生成 alpha.2 扩展+指南 ZIP，离线检查。用既有有限工具完成能自动执行的隔离启动/本地负向验证；不安装覆盖普通用户 profile，不把静态或 Chromium 证据冒充安装Electron/NSIS全矩阵。

允许在 Git 外新目录使用现有生产 CLI prepare/sign，sequence3、短期有效的离线 alpha.2 清单，公钥正控/坏签名与同版拒绝；不读取/输出私钥正文，不上传。这仅准备未来发布材料。若采用此项，必须先固定来源并保持 clean，记录完整副本字节身份。

## 5. Stop and handoff

写 docs/desktop/RELEASE-ALPHA2-CANDIDATE.md 和 INTEGRATION-STATE，精确记录已做与 NOT RUN、源SHA、制品hash和本地路径。同步本批 main 记录并核远端；仍不发布阿里云/频道。给用户一个具体安装包和简明审批内容，等待正式发布确认。
