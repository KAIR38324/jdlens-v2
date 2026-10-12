# CCR-13 Task9：独立用户流程测试交付候选

2026-10-12。作者 `/root/resume_assembly_qa_author`。状态：**CANDIDATE / TESTS EXECUTED，等待 root 独立源码、证据复核与集成裁决**。作者不记录集成 PASS / REVIEWED，不合并、不 push、不部署、不启动后续阶段。

## 身份与写域

- 唯一工作树：`C:/Users/KAIR/.codex/worktrees/resume-assembly-qa/JDLENS-V2`；独占 `codex/resume-assembly-qa`。
- 起点 `91fdfd5bb6e633ef28e7fb0865ebdee8ce5147b7`，只读生产与已接受 Task8/main 相同；合同树始终为 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。
- 本次完整最终浏览器与最终 Web 四门禁实际测试 HEAD：`c69a794640a890fa9f4e036f41b216402df2787f`；测试前后 source 无变化。本文单独报告提交，不改变受测测试或生产。
- 授权来源是主仓最新 ASSIGNED `CCR13-QA-IMPLEMENTATION-PROMPT.md`，不是本树旧 PREPARED 文档；root 明确交接 3100/4010 后才运行浏览器。
- 新增 4 个 `resume-assembly*.spec.ts` 与 4 个同前缀必需 fixture/helper/provider。必需运行装置均已提交，无 ignored 临时脚本依赖。生产、契约、锁、配置、旧断言、主持记录、其他工作树零修改。旧 `makeBaseGraph` 仅复用已提交的 V2 合成工厂，不调用其未初始化数据库 helper；没有读取旧 JDLENS。

## 有限执行结果

最终同一个 HEAD、同一次 Playwright 运行：**73/73 passed，native exit 0，227.824851 秒；0 unexpected / skipped / flaky，1 worker、retries 0、每例默认 60000ms**。其中新 64 个场景为：AI 12、备份 7、事实/任务/资产 12、模板/PDF/无障碍 33。另 9 个直接回归为原 JD 工作区 5、T19 1、T28 1、原性能预算 2；没有重复完整旧 181 套。

从仓库根执行既有 `build:e2e` 后，沿用既有 `playwright.config.ts`：

```text
pnpm --filter @jdlens/web exec playwright test --grep 'AS-|F09 匹配工作区|M3 F05：性能预算测量|T19:|T28 清除业务数据' --reporter=list,json --output=../../temp/resume-assembly-qa/final-e2e
```

执行前清除 parent HTTP/HTTPS/ALL 代理、设置 loopback NO_PROXY 与 CI。原始 JSON 中的 `stats.expected=73`、`skipped=unexpected=flaky=0` 和各 case 结果可逐项复算。`--list` 只用于发现，不作为执行证据；新套发现 64，总库发现 245/44 files 是旧 181+新增 64，并非全 245 已通过。

## AS-01～20 实际追溯

以下全部结果来自上述同一次 `c69a794` 运行，不拼接早期装置失败轮次。`facts`、`ai`、`backup`、`presentation` 指 `apps/web/e2e/resume-assembly-<name>.spec.ts`；完整 case 名、路径、持续时间与附件在 `final-e2e.json`。

| AS | 实际 case / 装置 | 实际结果 |
|---|---|---|
| 01 | facts `offline no JD or Key, direction=false/true` | 真断网，选 work/3、项目、技能；facts 自动保存；所有选中条目逐字相等，未选教育为空，AI 请求 0，JD 0，母版原生 raw 不变。 |
| 02 | facts `whole-card cross-industry, hidden/custom selection` | 建筑与互联网整卡，倒序点击仍按源顺序；主动纳入隐藏证书/custom；展开完整原文；基本信息原样；实际预览看见隐藏来源内容。 |
| 03 | facts `independent same-name assets, edits and master update`、`custom library search rename clone…` | 同名不同 task/result/asset ID；真实编辑第二份个人总结正文与名称，第一份完整 content/母版 raw 不变；母版名称/revision 后续更新，双方 sourceContentSnapshot 不变，第二份显式正文编辑仍保留；复制、搜索、改名可用。 |
| 04 | facts `direction=true` | 仅方向、无 Key、断网仍 facts，direction.role 保存；AI 请求 0、原文不改。 |
| 05 | ai `actual Fastify suggestions…` | 实际 API-13 200/2.1，有确切原文证据与理由；显示和忽略保持 checkbox，实际点击采用才替换选择；母版零写，建议不创建资产。 |
| 06 | ai `tech/sales whole expressions…` | 同一母版 work/3→snapshot work/0；技术/销售表达实际不同，源事实快照相同；组织/岗位/日期/keywords/details 等完整保持，Key 仅 header，母版 raw 不变。 |
| 07 | ai 同上 | 真 API 结果整体校验后 direction-ai 自动新增，留在 Saved 组装页，未经过必选提案审核/手动保存；刷新仍同 ID。 |
| 08 | ai 真实 `fabricated`、`wrong-evidence`、`out-of-scope`；HTTP fixture `client…server is bypassed` | 三个实际 Fastify 正式保护返回 502/PROVIDER_RESPONSE_INVALID，完整批次零资产、名称保留、失败与重试/原文入口明确；另一个正式 Schema 合法的 HTTP 200 错证据在客户端/本地保护再次拒绝。 |
| 09 | ai HTTP `network`/`truncated`、实际 delayed `cancel` | HTTP fault 装置与实际 Fastify 明确分列；错误/取消保留名称和选项，不假 Saved；主动重试仅同一 result，取消迟到零写后只能主动 facts 恢复。 |
| 10 | facts `double activation and completed-task refresh`，AI network 重试，native quota 重试，同名双任务 | 真双击只一份；completed 刷新身份保持；失败重试与已验证保存重试同 result；不同同名任务仍独立。API-13 是完整 JSON，未捏造 SSE 重复事件覆盖。 |
| 11 | facts `native IndexedDB post-asset quota fault…` | native add 的成功事件确认资产已实际写入事务，然后 search put 抛 quota；观察资产/索引 0、task 非 completed/无 commit、完整 validatedResult 保留、UI 不 Saved；刷新同 task 直接重试成同 result，仅一套资产/索引。 |
| 12 | facts `draft refresh and guarded navigation…`，quota 刷新恢复 | 完整方向/选择草稿刷新恢复；未完成方向时真实链接离开和浏览器 history.back 均产生确认，拒绝离开留当前路由；随后明确 facts 保存，源和选择不混用。 |
| 13 | ai 实际 delayed `direction`/`selection`/`source` | 正式 HTTP 已抵达合成 Provider 后用户改变输入；Provider 故意忽略 abort，释放迟到结果仍零资产/零 Saved；当前输入保留，主动 facts 依新一致 snapshot 保存。 |
| 14 | facts source update/captured choice、active source archive/delete、custom library 管理 | 更新明确“继续原快照”后保存原 revision；有子 Custom 的依赖删除显示实际类型/ID，取消不写；活动草稿来源被归档/删除后拒绝提交且保留输入，归档源从新 selector 排除；已保存快照不跟随源状态改变；复制/归档/恢复/删除/Undo 真 UI。 |
| 15 | facts `real two-tab custom editor CAS…` | 两个真实同 context 标签；第一标签成功后第二旧稿出现保存冲突；native 存储仍为第一赢家，不静默覆盖，截图保留。 |
| 16 | backup native V1 upgrade、legacy 2.0 graph ZIP、unchanged original 2.0 fixture | 真 native IndexedDB version10/Dexie1 的十三表升级为当前；旧母版/JD/Variant 全实体与 ID/关系保持，Custom 空后可从真实入口创建。两个真 2.0 ZIP 分别覆盖完整旧关系和原始 frozen fixture hash/checksum 未重算原件；先原包检查零写后恢复，Custom=[]。 |
| 17 | backup `merge`/`replace`、native restore fault、6 corrupt negatives | 真 UI 2.1 ZIP：每文件 hash、count、包 checksum、文件闭集独立重算；Custom 全 content/selection/direction/parent、投递 live ID/full custom snapshot、事件关系恢复；自定义删除后历史完整且实际详情可读；Key/task/request/raw AI 不在包。真实 replace 成功 clear 后注入 custom put quota（计数确认），整个业务图 raw 回滚，再恢复。hash/count/额外文件/未知实体版本/悬挂 parent/新集合冒充2.0 全检查拒绝、零写。 |
| 18 | presentation 15 templates×A4/Letter=30；旧 m3-perf 2 | 每场景从真实新建入口保存 Custom，12 条 mixed 工作/60 bullets 多页实际 PDF；真实 download、PDF header、MediaBox、页数等于预览、CJK/English 名称和全部60事实可提取；屏幕无横溢。原 DOM P95=13ms≤100、复杂双页 PDF warmP95=94ms≤250，没有改预算。 |
| 19 | presentation `1280`/`768`/`390` keyboard+axe+reduced motion | 1280×800、768×1024、390×844；键盘名称/checkbox Space/生成 Enter；未配置 AI disabled 与原文入口；组装和 Saved 两次 axe，0 violations；实际按钮 computed transition=0/animation=none，非只检查媒体标志；scrollWidth≤clientWidth+1，实际三视口截图。 |
| 20 | 原 m3-match 5、T19、T28、性能 2 | 原 JD 仍逐提案采纳→派生预览；取消/partial/无 Key/任务管理全部原断言；T19 自定义字段/备份/删 JD 历史；T28 取消/确认清空与 Key 告知保留；全部原测试字节不变、实际通过。 |

## 真实与装置边界

所有正常创建实际经过简历库“新建自定义简历”；native seed 只是合成母版前置，V1 schema 创建、业务 readonly probe、配额/restore 故障注入均专项说明，未冒充用户点击。读取先以 indexedDB.databases 检查存在，再等待正式业务初始化与 required store；禁止 readonly open 创建缺库。

`resume-assembly-provider.ts` 调用实际 `buildApp`，监听端口 0，CORS 明确 3100；API-13 真实路由、generated 合同与事实保护实际执行。Provider 只接受合成 Key，动态结果来自当前 immutable request，无厂商/付费网络。`network/truncated` 和客户端旁路测试使用明确标注的 Playwright HTTP fixture，不计作真实后端保护。取消/方向/选择/母版迟到四项使用实际 Fastify+held Provider，正常 app.close。

实际看过三视口合成组装/Saved 截图以及 inkline-ats Letter、bilingual-twin Letter 代表首纸截图。三视口 axe 和所有 30 PDF 字节断言是自动化证据；没有声称逐个15模板做了完整人工打印/像素验收。

## 首失败保全与有限收口

所有轮次在各自独立目录，旧日志/trace/error-context/JSON 未覆盖。

| 轮次 | 实际结果 | 解释 |
|---|---|---|
| initial typecheck | native2，自有 TS errors | generated tuple、strict window cast、负例 const 等装置类型，修自有 TS；不算产品行为。 |
| list 初始/错误 grep | only discovery | 初稿60、补必要场景64；Playwright grep 完整 title 含文件名，`^AS-` 发现0；未把 list 当执行。 |
| run1 / 6b7de12 | 首例 fixture fail 后正常 Ctrl-C中断；后续 NOT RUN | 自定义 sectionId 错用非 UUID，真正 UI 正确拒绝；首 trace/正式 validator errors 保留，修为 UUID并 seed 前 versionedSchema assert。无产品 A。中断没有完整 JSON，不虚构运行统计。 |
| run2 / f6b6c202 | native1，52 passed/12装置failed | Next route announcer 与业务 alert 歧义；data 页懒初始化前不能读空 DB；依赖 UI 实际展示类型/短 ID；故障监视 put 而正式创建使用 add，首未触发故障；restore danger toast 是 alert。30 PDF/三视口当时已绿，但最终结论不沿用拼接。 |
| run3 / 614d419 | native1，定向14例11 passed/3装置failed | actual quota/restore/原包/API拒绝已绿；个人总结 label 同时匹配 textarea 与 preview region，历史 complementary 同时匹配 sidebar/详情，修限定实际 textbox/有名详情；没有减断言。 |
| final / c69a794 | native0，完整73 passed | 同一最终 source，全部64新场景+授权9直接回归重新完整执行。 |

root 源审要求的两个有限收口均执行：组装业务状态/错误限定 main 内实际区域并等待错误/重试控件，避免空 live region 假通过；AS03新增真实第二份正文编辑独立性，保留显式编辑而不错误要求第二份 content 仍等于第一份。native add成功→search quota 和 native restore clear成功→put quota 都有实际计数断言，未用“模拟错误通知”冒充事务故障。

旧 collection 中两个 Node smoke 在 Playwright收集阶段打印结果，未计入73浏览器数量。NO_COLOR/FORCE_COLOR 与 standalone next start 提示是既有 harness 警告，未归为产品缺陷；失败 pnpm wrapper末尾“Command playwright not found”也未掩盖此前实际失败。最终73原生0。

## 最终 Web 门禁与边界

根目录 offline frozen install native0；本树正式 client/API dependency build native0；既有 E2E build native0/20页。最终清除 E2E public变量/NODE_ENV override后，在同一 clean c69a794 串行：

| 命令 | native exit | 秒 | 结果 |
|---|---:|---:|---|
| pnpm --filter @jdlens/web run lint | 0 | 7.115 | ESLint |
| pnpm --filter @jdlens/web run typecheck | 0 | 5.857 | TS noEmit |
| pnpm --filter @jdlens/web run test | 0 | 53.013 | 59 files / 621 tests |
| pnpm --filter @jdlens/web run build | 0 | 92.359 | 正常 production build，20/20静态生成，包含assemble动态路由 |

`final-gates.json` 与各 `.exit` 保存每个子进程原生结果。最外 wrapper最后一次“查询无listener”的 PowerShell命令返回1，单列 `final-gates-wrapper.exit`；四个实际 gate 均0，不伪造 wrapper exit为0，也不重复正常构建。Web没有独立 test:contract script；完整 contracts/全仓0cache/完整旧181+新64/main最终门禁由 root 主持，作者 NOT RUN。

相对起点完整 source diff仅上述8个新TS文件。对 apps/api、packages、锁、根配置、Web app/配置/scripts的 `git diff --exit-code` 为0；合同tree a289不变。所有旧测试/断言/预算/超时/配置原样。报告另一个独立 Conventional commit；最终allowlist/clean身份收据在 ignored目录，报告提交不改变受测source。

## 证据与交接

本树 `temp/resume-assembly-qa/`：最终 `final-e2e.log/json/.exit`、64发现列表、所有首轮失败原件、30实际PDF与首纸PNG、各业务截图、事务/CAS/错误截图、正式API合成请求ledger、原预算拷贝、四gate完整log/exit/json、端口归还与边界收据。`evidence-hashes.json` 保存479个原件的相对路径/字节数/SHA256；原件均合成，不含真实用户资料/Key。

关键SHA256：

- final-e2e.log：`7dbbc2eefb8cebee230917e8092865ca0b6050e826fd62d07bb3fb952aaf1f1f`
- final-e2e.json：`8afdd53a690f9b833335e2664f7e7af11c448ea2954a65db86fa9140f846a98f`
- final-gates-test.log：`d3f71d6d08c27433c8ab2cd1963a59277f8aff5c283c0edbbf29e84a1739d065`
- final-gates-build.log：`9b4acbb308f5490c1ab5b804900e289ed1c1ad470702dcb595c74ad293542d72`

可复现生产 A 候选：**0**；新增 B 候选：**0**，均待 root 独立裁决。已登记的 Task8 B01全局 API reachability接线未在本任务修复/重裁。

NOT RUN：完整181旧套/全仓主线0cache、真实付费Provider/真实Key、Firefox/Safari/Edge人工、人工读屏/实际打印、Docker/Linux/部署/Release、实际中文交付视频与GitHub push。旧T21a既定预期失败由root最终全套单列，本作者没有把它当普通PASS。

最终浏览器由既有Playwright teardown结束，合成Fastify正常close；现场3100/4010 listenerCount=0，`ports-returned.json`时间为2026-10-12T07:15:28Z。端口已归还root。完成本报告/clean身份交接后作者停止写入，等待独立复核；不自己修生产或开启下一阶段。
