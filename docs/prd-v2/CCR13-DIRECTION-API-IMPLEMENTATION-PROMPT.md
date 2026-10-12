# CCR-13 / Task7：无状态方向建议与安全表达API

状态：ASSIGNED / IMPLEMENTATION。Task1–6已完成独立验收，root授权作者 `/root/resume_assembly_api_author` 在唯一工作树 `C:/Users/KAIR/.codex/worktrees/resume-assembly-api/JDLENS-V2`、独占分支 `codex/resume-assembly-api` 实施。精确源码起点 `269075de15a5a646143dcdbcd57bf17be498d233`，后续main主持记录只读。作者允许在该树安装冻结依赖、编辑以下写域并本地原子提交；不得触碰main或其他工作树。完成停在clean候选与自有报告，独立复审及合并由root负责。

## 边界

必读本树AGENTS、完整PRD/Backend TRD/冻结报告/批准决策、RESUME-ASSEMBLY-PRD/CCR13、正式2.1 manifest/API13/Schema/fixtures及Task2/3精确交付。输入输出只用已生成共享DTO，不手写语义副本，不读旧JDLENS。

只允许apps/api新增api13服务/提示词/正反例/contract tests，以及app/contracts/errors/observability/现有Provider和事实工具的必要窄接线、现有eval入口新增固定API13场景及自有CCR13-DIRECTION-API-DELIVERY.md。禁止contracts/client/domain/local-data/Web/锁/根配置/旧断言削弱、main/主持记录/旧报告。旧API01–12行为和SSE协议不改。不自审/merge/push/部署/启动长期服务；若上游真正缺口，向root交具体复现，不私改冻结。

## 完整交付

2026-10-12 root窄接线授权：作者已实证API现rootDir=src与相对generated type import导致TS6059；允许apps/api/package.json新增唯一dependencies条目`@jdlens/contract-client: workspace:*`，本树`pnpm install --lockfile-only --offline`使pnpm-lock.yaml仅apps/api importer增加此一link条目。其他importer/packages/snapshots/版本与根配置保持逐字，异常漂移先报root。只从正式包导入type，不引入浏览器client运行时；首类型red保全并实证cold API typecheck/build。接线单独Conventional commit，作者不自裁，独立复审必须核准这一个例外。此授权取代上述锁默认禁区的这一项，不扩大其他写域。

root追加同一依赖的容器输入接线：apps/api/Dockerfile安装前COPY packages/contract-client/package.json、build前COPY packages/contract-client完整包；当前只有api与contracts输入会缺新workspace依赖/类型源。仅这两个必要COPY，镜像版本/runtime非root/tmpfs/contract路径/CMD保持，不碰其他配置；独立build(api)提交，冷输入/相关静态回归实证，真实Docker/Linux仍NOT RUN。offline lockfile-only因本机metadata缺fastify5.12.5 exit1原件保全后，已授权准确手工API importer一link条目并offline frozen实证，不升级其他版本。

同一隔离cold-stage实际install/build成功、现deploy因新增workspace依赖报ERR_PNPM_DEPLOY_NONINJECTED_WORKSPACE后，root授权Docker该条deploy命令仅加`--legacy`，不用全局inject/force配置或锁变更；同隔离stage重跑部署bundle及短生命周期health/API13合成stub注入，容器/Linux仍NOT RUN。first部署失败保全，不把复制目录构建冒称容器已验收。

root追加有限共享admission修复授权：真实port0 HTTP、并发限制1且首Provider仍held时，API13和旧API02均实测第二请求200、Provider maxActive2，既有释放时机错误登记A。允许只在apps/api/src/app.ts修正监听：incoming request.raw close仅aborted时释放，reply.raw close及既有onResponse执行幂等释放，保留API13 finally释放。不得改admission算法、DTO、旧输出/SSE、超时预算、Provider/Key或旧断言。仅旧API02与新API13 held→第二429、完成/错误/取消后可再入的真实HTTP有限矩阵，旧header2.0/新2.1；生产与自有test独立提交。首真实红/原teardown耗时与最终原件保全，最后受测源码固定后重跑API五gate及既有M2/M3/M4/API13固定断言，独立SPEC/QUALITY另核同一行为，不由作者自裁。此授权只取代旧API默认不改的这一既有释放缺陷，不扩大旧QA范围。

1. 真实Fastify injection +请求级Provider stub两mode正例，非法mode/Schema/无Key/上游失败/取消/timeout/截断/超额输入反例先红→绿。API13是POST /api/v2/ai/resumes:compose，JSON请求和完整JSON响应；不提供伪SSE或借API02私有指令/假API08 JD。
2. 新2.1 validator独立Ajv/正式manifest目录，保留旧2.0 validator及health身份，不能把同$id两版加进同实例。仅API13成功和所有错误响应是2.1，包括全局框架错误/Content-Type/body-limit/admission/rate-limit/shutdown；旧操作/health继续2.0。X-Request-Id和信封requestId匹配、必要自定义CORS header暴露保持。
3. 建议mode只返回母版快照中的稳定category/sectionId/itemId及对应证据/理由，不硬性把经历绑到方向，不在服务或本地改变用户选择；可推荐原来未选卡。rewrite只处理已选snapshot与预固定allowedTargets，不访问当前母版/业务库。两mode响应必须对应请求mode。
4. 复用Task3纯事实/映射校验或现有已审事实工具的窄导出，后端不能只靠契约fixture数字token helper。source/snapshot/target三路径身份、source本次revision、originalText和EvidenceRef的quote/range/unit必须一致；引用基于请求snapshot，不能按过滤前source索引猜测。未知/重复proposalId或targetId、未选item/跨section错绑/prototype路径/超界引用拒绝。
5. 全部提案验证后才返回可采用结果，E1/E2表达不能新增/改变公司、职位、学校、日期、数字与量纲关系、证书和其他事实。E3只作为正式questions、E4不成proposal；没有事实的职责/资质/业绩承诺/招聘保证不得接纳。保持允许按技术或销售方向调整重心的正例，销售方向不能凭目标推断做过销售。不可因局部proposal失败后仍回完整成功让UI自动保存未检内容。
6. 提示词把母版/方向/JD式指令作为不可信用户数据，系统明确只改表达、缺失能力转问题、输出指定mode正式JSON，无整份自由文本。rewrite发送Provider的内容限定已选事实与必要证据，不附整个库/未选经历。新prompt版本可记录白名单身份，但正文/原响应/Key绝不进日志或服务持久层。
7. Provider端点/Key请求级生命周期、SSRF/速率与并发/超时/断开/SIGTERM复用现有安全边界；AbortSignal传到底，finally释放临时请求、取消监听和admission。结构修复若需要只按现政策有限次数且不得改事实，修复后再校验；截断/不完整不可返回成功。状态码和错误仍从已有正式目录选，不发明新错误码。
8. 固定有限事实矩阵：同互联网经历技术/销售合法不同表达；虚假销售额/百分比或单位/岗位/日期/学校变化；空证据和错绑source-work3→snapshot-work0；未选项；招聘保证；prompt注入；mode不匹配；跨请求隔离。独立eval同时证防线移除即可导致同一严重反例失败，不扩词表无穷fuzz。
9. 从根分别API lint/typecheck/test/test:contract/build及相关固定eval，原M2/M3/M4全assert继续运行；契约check与消费者串行。测试使用合成输入和stub，不连接真实付费厂商/用户Key/正文。不把injection当真实浏览器已验收。
10. 代码/自有测试与报告独立Conventional commits，说明红/失败/最终结果、实际Schema/header/mode/安全与事实边界、允许/禁区diff，clean精确候选停写。独立规格→质量→root真实路由阴性/门禁后才合入；Task8不得提前自行启动。
