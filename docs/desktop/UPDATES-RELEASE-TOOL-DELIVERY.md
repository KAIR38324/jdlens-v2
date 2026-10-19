# 离线更新发布工具候选交付

后续主持结论见[本地集成复审与验收记录](UPDATES-INTEGRATION-REVIEW.md)。下文保留作者交付时的候选状态与历史证据；不代表当前待办。

日期：2026-10-19。Task 7 作者候选，等待主持独立复审；不是正式发布或整个更新功能的接受结论。

## 源与范围

- 专属分支 `codex/windows-update-release`，基线 `b9da3ba34a4c5deb02e10596cbe472596bacddfc`。
- 代码提交 `62ecfcb736994cb943bf5b82cd40c387de5d3ec3`：仅 `scripts/update-release.mjs`、`scripts/update-release-provenance.mjs`、`src/__tests__/updates-release.test.ts`（均位于 `apps/desktop`）。本报告单独提交。
- 未修改 package/build/主入口/配置/锁/产品版本、Web/API/本地数据库、冻结 contracts 或主持状态；contracts tree 仍为 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。
- 遵照批准的两份 2026-10-19 更新计划，仅实现本地 `keygen`、`prepare`、`sign`，无云 SDK、网络、上传、发布、安装或 Computer Use。

## 行为与使用

先在仓库根用 `pnpm --filter @jdlens/desktop run build` 构建共享纯协议。CLI 引用 `dist/update-protocol.mjs`，不复制或分叉协议；该模块不属于应用 ASAR。

```powershell
node apps/desktop/scripts/update-release.mjs keygen --out <Git外新私钥文件的绝对路径>
node apps/desktop/scripts/update-release.mjs prepare --receipt <本树apps/desktop/release/update-provenance.json的绝对路径> --out <Git外全新发布目录的绝对路径>
node apps/desktop/scripts/update-release.mjs sign --prepared <发布目录/prepared-release.json的绝对路径> --private-key <Git外私钥文件的绝对路径> --key-id <编译配置内ID> --sequence <正整数> --published-at <UTC时间> --expires-at <UTC时间>
```

尖括号为待维护者明确提供的值，不是可直接执行的示例。工具不接受版本覆盖、URL、私钥正文、上传凭据或自动选择旧包的参数。当前 tracked 配置为 disabled，真实 `prepare` 会拒绝；本任务未生成生产密钥，也未启用在线更新。

`keygen` 只接受 Git 外新文件，同时生成 `.pub` 公钥文件。检查所有既存父目录无 symlink/junction；拒工作树、Git 元数据目录、bare repository、标准 profile/安装位置和已有目标。私钥以 0600 创建；Windows 使用当前用户 SID 与 SYSTEM 的受限 ACL，设置失败则移除本次私钥并报固定错误码。CLI 不打印或返回私钥，错误只输出固定码。

`prepare` 只消费固定 `apps/desktop/release/update-provenance.json`；所有原件都从该 release 根推导，不采信 receipt 中的文件路径。它重新检查当前 HEAD/clean、root version、lock/config SHA256、完整 Setup size/SHA256/SHA512、ASAR size/SHA256、runtime manifest/components 和 resources 根的 updater-components SHA256、实际六项 fuse 与版本、smoke native0、fresh-default 身份。runtime 的每个文件逐 hash/size 检查，并核实际文件集合无遗漏、额外文件或链接。输出根必须全新；复制后核 Setup，并再次检查整个源链，最后才独占原子写入 prepared receipt。

`sign` 重新核以上源链及 prepared receipt/复制的 Setup，要求 Ed25519 私钥与当前配置指定 keyId 的 SPKI 公钥一致。版本/频道/大小/hash 来自已验原件；序号及时间通过同一生产 authenticate 校验。输出 `channels/<channel>.json` 为无尾换行、固定字段顺序的完整签名 envelope；`upload-manifest.json` 列精确相对路径、bytes/hash 和上传顺序。EXE、prepared receipt、频道及上传清单均禁止覆写。原子文件提交使用独占 hard link，避免 rename 的覆盖语义；只清理本次临时文件，没有递归删除。

维护者后续仍需审批真实版本、公钥/域名与原件，先上传不可变 EXE、核下载 hash，再原子替换频道；本工具不会读取远端目录或证明某版本从未在其他发布目录/线上出现，远端禁止覆写由批准后的发布流程负责。

## 作者验证

最终串行门禁于 2026-10-19 03:12:13Z 至 03:12:48Z；Node `v24.19.0`、pnpm `10.5.2`，cwd 为本专属树。执行时 HEAD 为基线，三个待提交源码文件的逐 bytes/SHA 与代码提交一致，原件 `temp/update-release-author/gates-receipt.json` 逐项绑定。前置 frozen install 原生0；最初无锁漂移、复用依赖、零下载。

| 命令 | 结果 | 秒 |
| --- | --- | ---: |
| `pnpm --filter @jdlens/desktop run lint` | native0 | 3.47 |
| `pnpm --filter @jdlens/desktop run typecheck` | native0 | 2.03 |
| `pnpm --filter @jdlens/desktop run test` | native0，28项 | 24.81 |
| `pnpm --filter @jdlens/desktop run test:contract` | native0，2项 | 2.11 |
| `pnpm --filter @jdlens/desktop run build` | native0 | 2.70 |

新增六组使用实际文件系统、Git、Node crypto、Windows ACL、junction 及锁版 fuse parser。正控制为 **明示 synthetic 非可执行文件/receipt** 的 prepare → sign → 生产协议 authenticate；不启动任何 EXE。反例包括源 HEAD/dirty、receipt 字段/版本/lock/config/ASAR/runtime/hash/size/fuse/smoke 篡改、额外 runtime 文件、路径链接、任意 receipt、Git 内输出和私钥、现存输出、错 keyId/公钥、非法序号/时间、prepared/复制包替换及私钥正文不回显。

红绿原件全部保留：

- `red.log`：实现前六组因 CLI 模块缺失全部失败，native1。
- `green-attempt-1.log`：四绿两失败；两处是测具方法错误（Windows 文件 symlink 无权限、只读 prepared receipt 未先 chmod），不是产品通过。后改用自有目录 junction，并显式 chmod 合成攻击目标。
- `git-directory-negative-red.log`：`.git` 目录内私钥预期拒绝但实际创建，真实 native1；改用 `--absolute-git-dir` 同时覆盖 worktree/Git 元数据/bare repository 后关闭。
- `green-attempt-2.log`：六组 native0；最终完整门禁另包含实际 fuse 位翻转反例。
- `clean-claim-mutation.log/json`：精确移除 sourceClean 防线后，原 receipt 阴性出现 Missing expected rejection、native1；随后逐 byte 恢复原源码，最终完整门禁 native0。
- `final-*.log`：上述五项最终原始 stdout/stderr。ignored runner 使用固定命令参数，Node shell deprecation 警告保留；未把此警告或早期方法失败删成无瑕疵执行史。

## 证据限制与交接

provenance 能证明当前本地源、文件、hash 与成功包链记录一致，不能密码学证明 JSON 一定由 package.mjs 产生，也不防控制同一 Windows 用户的攻击者同时重写全部源与证据。真实 receipt 生产端由 Task 8 负责；此任务没有手拼真实发布 receipt。

真实默认 fresh package → provenance → prepare/sign 绑定 **NOT RUN**；当前 disabled 配置与无生产密钥使正式签名本就不可执行。正式包/ASAR闭集、真实 SDK 下载/跨进程恢复/NSIS/业务及 Key 保留、根 check/完整浏览器、国内域名可达性与云发布均不在本任务的完成声明内。用户已将 CU 验收后置。作者交候选后 clean STOP，由主持组合 Task 8、独立复审并决定后续门禁；未自行 PASS、merge、push 或发布。

## 独立复审 P2：固定 Git 检查不继承重定向环境

独立复审在初次候选 `c5a1a2c11f09b817e0fc9d94cd7c08066c0048e6` 发现：`outsideGit` 的只读 Git 子进程继承 `GIT_CEILING_DIRECTORIES`，可把真实工作树内 nested 路径错误当作 Git 外，从而生成私钥。`GIT_DIR`/`GIT_WORK_TREE` 也会改变发现和来源 HEAD 检查。这是本机发布工具的 Git 外密钥边界缺陷，不是远端签名绕过；初次交付结论不能用来关闭它。

有限返修仅给 helper 的两处固定只读 Git spawn 添加共同 `trustedGitEnv()`：构造新的子进程 env，大小写不敏感过滤全部 `GIT_*`，保留固定 `-C` 根、原 Git 元数据/bare/worktree 发现规则。没有修改调用方环境、用户 Git 配置、其他生产模块或协议。

`git-environment-red.log` 先在原实现真实运行 CLI：CEILING、无效 GIT_DIR＋WORK_TREE 两子场景均 native0 意外生成合成私钥；来源 helper 读取了另一个合成仓库 HEAD。原断言共4失败、native1。最小修复后同一套 `git-environment-green.log` 为4/4、native0：CLI native1 正确拒绝，私钥和 `.pub` 均不存在；source helper 返回固定仓库 HEAD/clean，调用进程原 GIT_DIR/CEILING 值仍保留。测试只用自有 Temp Git 仓库及 ephemeral Key，没有将该红例私钥放入真实项目树或日志。

最终在同一专属树串行重跑五项门禁，2026-10-19 03:24:28Z 至 03:25:08Z，Node24.19.0/pnpm10.5.2：lint native0/3.36s，typecheck native0/2.45s，test 32项 native0/30.29s，test:contract 2项 native0/2.23s，build native0/1.28s。原件在 `temp/update-release-author/git-environment-fix/`，保留初次全部收据不覆写；新收据逐 bytes/SHA 绑定受测源码。真实 fresh 包绑定与安装/CU 仍 NOT RUN。此次有限 fix 单独 Conventional commit，提交后 clean STOP，交主持按原例独立复验。

### 同一 P2 续修：Git 不可用或异常发现不能授权写入

独立复验确认 `b59bdfdce64b4171be4ca627c06f16bb37541558` 的原49断言与 CEILING 控制已绿，但只读 Git 不能启动时仍被当作 Git 外。作者在同一有限返修域增加真实 CLI 红例：仅子进程 PATH 限为 Windows System32（全路径 Node，whoami/icacls 仍可用），git ENOENT/status null，旧 CLI 意外 native0；损坏 `.git` 指向导致 Git128时旧 CLI也意外 native0。两子场景与父测试共3失败，原件 `git-unavailable-red.log`，未打印合成私钥。

最小修复只认可 Git 在子进程固定 C locale 下的明确正常 Git 外结果：status128、空 stdout，stderr 精确为 `fatal: not a git repository (or any of the parent directories): .git`。status0仍拒 Git 内；spawn error、signal、未完成、其他退出码或其他诊断统一 `UPDATE_RELEASE_GIT_DISCOVERY`。不修改用户 PATH/locale/Git 配置，也不把异常128与正常Git外混同；无法可靠确认时要求维护者修复Git环境后重试。

同一真实负例修后 CLI native1、私钥/.pub均不存在；正常 Git 外生成仍 native0，原 Git 内/`.git`/CEILING/重定向控制仍绿。聚焦 `git-unavailable-green.log` 共8断言 native0。最终五门禁于 2026-10-19 03:31:21Z 至 03:31:58Z 串行全 native0：lint3.27s、typecheck1.95s、test35项28.55s、contract2项1.92s、build1.16s，Node24.19.0/pnpm10.5.2。新原件另存 `temp/update-release-author/git-unavailable-fix/`，所有旧日志与收据保留；独立 Conventional 提交后 clean STOP，交主持复验，不自行关闭整个 P2 或宣称发布接受。
