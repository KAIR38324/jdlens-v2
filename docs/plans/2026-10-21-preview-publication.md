# Windows 预览版发布收尾

用户最新目标要求持续开发到直接发布，减少额度与CU开销；本计划接续连接测试修复，不重开已关闭的更新、安全、SSE或分页审查。产品范围保持2.0.0-alpha.0 / Windows11 x64未签名预览，源仓private，不购买服务或调用付费Provider。

1. 接受37ec8e4有限独立复审及真实单常量撤回反例，主持核原件后本地集成。旧c031包永不上传。
2. 在独立树C:/Users/KAIR/.codex/worktrees/windows-preview-publication/JDLENS-V2、分支codex/windows-preview-publication（基点5032131）由root独占修正文案，可与步骤1只读复审并行：apps/web/app/docs/page.tsx、README.md、SECURITY.md、CHANGELOG.md，以及docs/desktop/README.md、QUICKSTART.md、KNOWN-LIMITATIONS.md、UPGRADE-RECOVERY.md、UPDATES.md、RELEASE-CHECKLIST.md。只更新下载、当前更新体验、支持与验收边界，不改路由/业务/契约/依赖/版本。
3. 下载沿用已建香港OSS固定updates路径，不开新付费服务。支持使用维护者当前GitHub公开资料中的联系邮箱，核账号/公开地址与MX并保存非秘密原件；不得发测试邮件冒充用户，不承诺收信或回复时限。公开入口资料证明和端到端邮件投递测试分开记录，后者未执行则NOT RUN。无需为支持创建新公开源码仓库。
4. 文案通过有限独立核对，必要包级门禁与最终main无缓存check；保留所有断言、时限、重试预算。旧246浏览器主线对未改业务仍为历史证据，直接设置请求回归另证，不无限重跑。
5. 固定clean main HEAD后默认fresh打包、静态/许可/fuses/秘密标记扫描、来源收据、离线prepare/sign/正负认证。冻结HEAD到签名完成，不复用旧制品或覆盖证据。
6. 用该精确新Setup真实覆盖已有owned合成实例，先确认正常退出和profile ownership；四外部canary、注册leaf、全部安装payload及closed profile逐hash。正常显窗启动，少量必要人工冒烟可用；CU完整矩阵后置，不把其NOT RUN改PASS。
7. 所有可自动完成项先完成。以新来源和制品记录RELEASE-CANDIDATE报告、SHA256、签名状态、能力及所有NOT RUN；稳定2.0、其他系统、干净VM、真实Provider/读屏等未验不作承诺。
8. 正式上传前核线上目标无旧正式版本；只允许不可变releases/2.0.0-alpha.0/下载对象及指定channels/alpha.json。上传EXE、校验和/必要公开使用材料，限定HTTPS GET权限；核匿名完整下载SHA256/SHA512与签名，最后发布频道并用真实更新协议验证。无List/写/删除公开权限，不改北京桶或账号BPA。
9. Git main普通推送并核远端身份，必要预发布标签遵循app-v2.0.0-alpha.0且不移动既有标签。保持源仓private；私有GitHub Release不冒充公开下载。实际下载/频道/远端都成功才记录RELEASED，交付可用国内下载链接、校验和、安装说明和限制。失败保留原件并直接修复，不凭意图记完成。
