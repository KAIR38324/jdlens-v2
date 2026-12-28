# 安全政策（SECURITY）

JDLens V2 处理的是求职者的简历、JD、投递记录等敏感个人数据，并以 BYO Key 模式接触用户的模型服务密钥。安全问题按最高优先级处理。

## 漏洞报告渠道

**请不要在公开 Issue / PR / 讨论区报告安全漏洞。**

发现安全漏洞，请登录 GitHub，在[私密漏洞报告表单](https://github.com/KAIR38324/jdlens-v2/security/advisories/new)中提交。普通功能问题和建议可以在[项目 Issues](https://github.com/KAIR38324/jdlens-v2/issues) 公开反馈。

报告中只需说明产品版本、影响范围和最小脱敏复现步骤。请勿附上真实密钥、简历正文、完整备份或 Windows 用户目录。如果怀疑密钥泄露，请先停用相关 AI 调用，并到服务商处撤销或轮换密钥。

## 支持的版本

| 版本流 | 状态 |
|---|---|
| `2.0.0-alpha.1`（当前 Windows 未签名预览） | 修复由集成流程接受；不构成稳定版支持承诺 |
| 冻结契约 `2.0.0`（`packages/contracts/`） | 契约本身的安全缺陷走 CCR 流程修复 |
| 已批准的 `2.1.0` 增量 | 与原 2.0 分开生成/校验，变更仍须走批准流程 |

正式 `2.0.0` 发布前，不提供对历史 alpha 版本的回溯修复承诺。

## 安全模型概述

- **本地优先**：业务数据由浏览器或桌面用户目录的 IndexedDB / Dexie 保存，未做全库加密。桌面固定 `%APPDATA%/JDLens`、`persist:jdlens-workbench-v2` 和 `http://127.0.0.1:31873`；安装目录不是数据目录。无账号、云同步、自动遥测或第三方分析脚本。
- **无状态后端**：`apps/api` 不持久化任何用户业务数据或密钥；无数据库。
- **BYO Key**：桌面新保存的 Key 经 Electron safeStorage / Windows DPAPI 保护，密文位于与业务库分离的秘密 IndexedDB。普通 Web 仍在独立秘密 IndexedDB 保存明文。请求时 Key 临时解密，必要内容与 Key 经无状态 API 发送至用户自配 Provider；后端不持久化，备份不含 Key。
- **保护失败**：不可用时不新增明文 Key；未知保护格式或解密失败停止 AI 请求、保留原记录，可重新输入或删除。旧明文迁移失败不会偷偷删除原 Key；成功迁移或删除也不承诺擦除数据库日志、文件系统或旧备份中的历史残留。DPAPI 不保证防住同一登录用户下的恶意进程或已被攻陷的应用。
- **桌面入口**：仅 loopback、固定 origin、每次启动的应用会话校验；renderer 隔离和窄 IPC 不提供任意文件/命令能力。普通浏览器直开桌面端口不是受支持入口。
- **文件解析**：桌面 PDF/DOCX 在内置本机 API 处理，不必发往外网；Web 送至其部署的 API。AI 与公网 URL 抓取仍需要外网，均非离线 AI 承诺。
- **扩展最小权限**：浏览器扩展仅声明 `activeTab` / `scripting` / `storage` 与按需的目标站点 origin；抓取的 JD 通过一次性 handoff（128-bit nonce、10 分钟 TTL、单次消费）交回工作台，URL 只携带 handoffId，且写入前需用户双确认。
- **不承诺项**：扩展暂存为明文，不能保存 Key。业务备份包含个人数据，不应公开分享；DPAPI 保护不使整机或整个备份变成加密存储。详见 [桌面隐私说明](docs/desktop/PRIVACY.md)。

## Key 处理红线（贡献者必读）

以下行为在任何代码路径中都是**不可接受**的，评审会拒绝合入：

1. 将 API Key 写入 IndexedDB 业务库、备份文件、日志、错误上报或 URL；
2. 将 API Key 发送到用户未显式配置的任何端点；
3. 服务端持久化 API Key 或请求正文中的业务内容；
4. 在扩展存储中保存 API Key；
5. 新增任何形式的遥测、分析脚本或隐式外发请求。

涉及 Key、隐私数据、删除/备份边界的改动必须有负例，证明桌面新 Key 不以明文落库、业务备份/日志/URL不含秘密、失败不外发；不能用正常路径或作者计数代替独立接受。

## 依赖与供应链

- 依赖版本由 `pnpm-lock.yaml` 锁定；升级涉及安全修复时在 PR 中注明 CVE / advisory 编号。
- Docker 镜像以只读根文件系统、`no-new-privileges`、资源限额运行（见 `docker-compose.yml`）。
- 首发依赖审计与实际包的资源/许可清单需分别检查；`pnpm audit --prod` 不覆盖 Electron 二进制、Windows 或未知漏洞。未签名预览包不承诺 SmartScreen 信誉；不得要求用户关闭 Defender。
