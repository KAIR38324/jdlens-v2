# 本轮生产依赖安全审查

日期2026-10-08；实跑主线 `5569021`，依赖锁和生产代码与 `c5b46d4` 相同。主持人执行生产依赖扫描，修复作者另行隔离，不使用真实Key/用户正文。

初次 `pnpm audit --prod --json` 使用机器默认npmmirror registry，返回 `ERR_PNPM_AUDIT_ENDPOINT_NOT_EXISTS` / exit1；这是审计端点不可用，不能报漏洞为零。改为命令级官方registry `pnpm audit --prod --registry=https://registry.npmjs.org --json`，不改机器或项目registry配置，返回 **exit1，45条advisories：critical3/high21/moderate16/low5，175 production dependencies**。原JSON及stderr只存ignored本地 `.qa-production-dependency-audit-npm.log` / `.qa-production-dependency-audit-npm.stderr.log`，未提交缓存。

## QA1-A10 / 生产依赖安全 / CLOSED（原红测记录如下）

安装树实际 `apps/web > next@16.3.1`，App Router、Windows文件系统、`next.config.ts` 未启用Cache Components。Next维护者的 [Windows服务器RCE公告](https://github.com/vercel/next.js/security/advisories/GHSA-p293-qw3h-jr36) 指明此配置/版本范围受影响、16.3.3修复且无已知workaround。此项按本轮安全试用门槛阻塞登记，依据为官方已披露漏洞、实际lock路径和本项目配置匹配；**没有在用户机器执行RCE利用，也不声称已成功利用**。独立修复至少采用包含全部当前Next公告补丁的16.3.8并复跑完整门禁。

其余两条critical是AVIF图像优化与Node ImageResponse；仓库当前没有 `next/og` / ImageResponse调用或next/image业务路径，不能把安装依赖自动说成所有漏洞均可利用。升级仍消除已知受影响依赖，最终需要复扫与行为回归。Fastify/undici等告警也须区分版本存在与路由可利用性；本次不执行任意外部攻击或无限fuzz。

| 告警包 | 安装版本 | 本次告警条数 | 覆盖所有本次公告的最低修复版本 |
|---|---|---:|---|
| next | 16.3.1 | 9 | 16.3.8 |
| fastify | 5.8.5 | 7 | 5.12.5 |
| undici | 6.28.0、7.29.0 | 13 | 各保留主版本：6.28.1、7.29.1 |
| fast-uri | 3.1.5、4.1.2 | 12 | 各保留主版本：3.1.8、4.1.5 |
| sharp | 0.35.3 | 2 | 0.35.5 |
| source-map-js | 1.2.1 | 1 | 1.2.2 |
| ajv | 8.17.1 | 1 | 8.18.0 |

上表来自本次官方npm audit返回，不是未经核对的“升级到latest”。补丁可用性、引擎/peer兼容和实际lock解析由独立作者在新树验证。仅允许受影响manifest/根overrides/lock最小安全补丁，冻结契约文件和语义不改；不能用audit ignore、降级severity、跳过测试或放宽schema解决。已有API文件安全/SSRF/CORS/资源/事实反例与Web完整E2E均需在最终组合主线复跑。

最新关闭：独立生产候选7a53cbf以d1577ef合入；main运行b6e0c67官方npm audit exit0，172 production dependencies、所有severity0。root独立五阶段0cached门禁、真实HTTP/浏览器及main14/14直接回归通过，详见FULL-QA-INTEGRATION-REVIEWS.md。原45条告警已由同主版本补丁消除，Linux元数据逐exact版本核验且frozen install保留；Docker真实执行仍NOT RUN。此有限安全项CLOSED不代替全项目最终试用门禁。
