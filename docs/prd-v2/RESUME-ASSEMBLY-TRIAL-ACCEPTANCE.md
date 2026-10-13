# 自定义简历：中文试用验收报告

2026-10-13；集成负责人 `/root`。结论：**PASS / MAIN LOCAL TRIAL READY / 本批交付完成**。CCR-13 Tasks 1–9、独立复审、分离合并及最终主线回归已完成，当前没有未关闭的阻断 A 类问题。十段实际场景的中文 MP4 已完成并核验，见 `docs/demo-video/FINAL-DELIVERY-REPORT.md`；本批代码/报告已普通推送至 `https://github.com/KAIR38324/jdlens-v2`，远端与本地 `d65cc77528d4141b26bed6d5929ecd1c1b0f14aa` 已现场核对一致。本同步记录提交后同批补推并核对，以 `INTEGRATION-STATE.md` 的最后核验和实际 Git 为准。未授权公开发布。

用户现在可以在简历库点击“新建自定义简历”，命名、选择事实母版、勾选完整经历/项目/技能，然后“按原文生成并保存”。无需 JD、方向、AI 配置或网络。方向与 AI 建议/整份表达均可选，填写方向不会自动改写，建议明确采用后才改变选择。生成成功自动保存独立版本；之后可编辑、改名、复制、预览、导出 PDF、关联投递及备份。唯一事实母版不被改写。原母版＋JD＋逐条采纳改写流程保持。

## 主线实测与可复核证据

- 精确受测 main：`85d7e2a143d73ff5a3496448f1fc07cc1c3dabd8`，结束 HEAD 相同、工作区干净、`git diff --check` 原生 0。组合生产源：`d41fe371066a25528020d72da3cf82fa11e56f83`。之后主持文档提交不改变该生产源。
- 契约检查 73.655 秒、无缓存全仓检查 444.414 秒、E2E 构建 55.110 秒、完整浏览器回归 681.007 秒、真正清除 E2E 标志后的普通构建 53.947 秒：**全部原生退出 0**。全仓五阶段成功且零缓存；Web 641、domain 295、local-data 209 项单元断言通过，普通构建 20 条路由。
- 完整 Chromium 245 项：**244 普通通过＋1 项既定 T21a 预期失败**；0 意外失败、0 跳过、0 flaky。单 worker、重试 0、原 60 秒超时和性能预算保持。T21a 实際失败且符合预期，不能计为普通产品通过。
- 原件：`temp/resume-assembly-main/task9/main-final-after-performance/{summary.json,e2e-report.json,contracts.log,check.log,build-e2e.log,browser.log,normal-build.log}`。原浏览器 JSON SHA256：`780cd0b9e5b0dc995e750f109548052111f0c6c37b28e02dbe23208679694b42`。独立解析后的 245 项标题/文件/行号与 AS 关联在同目录 `assembly-case-traceability.json`；关联数不能相加当成新增案例数。
- 既有真实 Fastify smoke 十检查原生 0、六次本地合成上游调用，证据 `task9/main-real-api-smoke/receipt.json`；API 源与最终受测主线相同。新 API-13 使用真实 Fastify＋合成 Provider 的正反例；Mock/fault injection 另列，均不代表付费厂商连通。
- 58 个注册工作树逐树核对；仅三份历史脏树原样保留，原作者全部 STOP。证据 `task9/recovery-final-all58.json`。冻结契约树 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728` 保持，2.0 与获批 2.1 并行，不增加私有 DTO 或后端数据持久化。

## 缺陷、架构与场景裁决

测试作者与生产修复作者分离，集成负责人独立源审、实际阴性测试、原件哈希校核后接受；作者摘要不作为 PASS。完整架构与原 T01–T32 风险矩阵及其历史执行证据见 `FULL-QA-TRACEABILITY-MATRIX.md`、`FULL-QA-TRIAL-ACCEPTANCE-REPORT.md`，本次新增 AS01–20 实际执行见 `RESUME-ASSEMBLY-TRACEABILITY-MATRIX.md`。已关闭阶段不重复启动。

| 登记项 | 实际红→绿与最终裁决 |
| --- | --- |
| T19 历史快照、T28 清空确认词 | 独立生产修复与直接回归已关闭，本次完整套件仍通过 |
| CCR-13 事务、取消/迟到、双标签 CAS、来源变更、备份兼容 | 独立 domain/data/client/API/UI 审核与实际阴性完成；新 64 项浏览器案例全部通过 |
| 预览与 PDF 页数/密度差异 | 实际可见纸页矢量快照修复独立接受；真实字体/隐藏/越界/导航迟到拒绝保持；原七项红测通过 |
| PDF-PERF-01 | 原 warm P95 971ms 超过 250ms；稳定证明缓存仍每次读取当前可见几何，原同断言 119ms；最终完整回归通过 |
| PDF-DECOR-01 | arch-blueprint A4/Letter 的明确装饰 ✚ 阻止导出；有限矢量装饰修复通过，用户正文同字符仍拒绝且零写入；最终全部模板回归通过 |
| 旧夹具与 2.1 备份兼容 | 非法 UUID/超限种子改成合法前置，保留非法负控；正式 closed-set/hash/count/graph 校验；密度前置按实际测量校准，旧业务断言不降低 |

十五模板 A4/Letter、实际多页中文/英文文本、嵌入字体与事实完整性有浏览器及独立 PDF 解析证据。代表实际 PDF 已渲染目视检查，不能冒称全部人工打印。Key 仅受控配置/header，后端无状态；备份关系、历史快照、事务回滚和恢复均保持。

既定非阻断 B：T21a 绕过受信任 Fastify 的恶意合约有效 SSE 纵深防线；ARCH-SSE-01 既定异常上游首帧/请求标识隔离；Task8 B01 API-13 专用 client 尚未联动全局 API 状态，页面自己的持久错误与重试可用。原哨兵保留，不夸称全部 B 已修。

真实付费 Provider/真实 Key/用户个人资料、Docker/Linux/外部 HTTPS 部署、人工打印/读屏/真实 ATS，以及新增功能整套跨浏览器回归仍 **NOT RUN**；既有 Chrome/Edge/扩展实际验收为历史范围，不移作新功能全套证据。裁决为可开始本地真实试用；公开部署、Release 与相应环境门禁另行授权。

## 最短合成数据试用

当前正式 Web 已启动在 `http://127.0.0.1:3100/`，简历入口 `http://127.0.0.1:3100/app/resumes`。打开首页进入工作台，在母版放入两段合成经历（互联网、建筑）和项目/技能；进入“简历→新建自定义简历”，命名并只选互联网经历，直接按原文生成。刷新确认版本仍在，修改该版本并检查母版原文保持；切换模板/纸张导出 PDF，创建投递关联该版本，再导出备份。需要方向表达时，另建版本并选择方向，主动采用 AI 建议或生成整份表达后核对事实。

原文生成不需要 API 服务。AI 需要自行配置服务/Key；项目已有 `scripts/start-local-trial.ps1`（Web 3103 / API 4012）及设置中的 API 覆盖入口。3103 与 3100 是不同浏览器存储来源，试用时继续同一地址保存自己的版本。本次额外后台 API 启动被自动审批拒绝（仅返回 `blocked by policy`），未执行，也未更改用户配置。
