# CCR-13 Task7 真实方向 API 集成复核

状态：**候选 PASS / REVIEWED / MERGED；真正 main 门禁待完成**。裁决人为永久主持 `/root`。已本地合入独立审查的 API/Toast 组合，不提前启动 Task8，也不将候选通过等同于完整功能可试用。

## 身份、范围与独立责任

- API 作者 `codex/resume-assembly-api` / `2962e02b2ee8cc7549afefbc384a8d53569c0d4b`，受测源码877bbc4，报告提交对源码零 diff，clean STOP。
- 独立 SPEC `cc3c4def27bc722ce84b94a38451067764557acc`，18有限主题；root完整读报告、探针、实际输出与命令，37原件大小/SHA独立一致。
- fresh 独立 QUALITY `6fd7d4747ebdf984d4511fbae7baaa9d08f89289`，20有限主题；root完整读报告、148行探针、真实HTTP/变异及结果，75原件大小/SHA独立一致。两审查者均只报告及ignored证据，clean STOP，未修改或裁决自己的生产修复。
- root接管已停止的Toast树仅作集成Git/ignored验证，组合候选 `738fafd0147287248fede83d60e5a441b71c12bb`。API/锁对2962e02、domain对EC作者7fa4204、Web对Toast作者66a8e5c分别零diff；frontend/backend/domain生产仍为各自分离原子提交。
- contracts tree `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`保持。相对main1c22eb6仅18个API路径、锁的API importer、Toast生产和新增自有test，共21源路径；旧API19测试断言、旧Web测试、共享包和根配置未修改。

## 实际产品行为与边界

API13 `POST /api/v2/ai/resumes:compose`支持正式JSON的selection-suggestions/rewrite两mode，独立2.1 DTO/Ajv/错误身份。Fastify字面冒号路由处理正确，旧12API、health及旧SSE仍2.0。新模式拒绝SSE Accept，不以静态Mock冒充动态Provider。

建议使用合法完整本次来源snapshot；表达只使用选中snapshot及固定targets。映射按category/sectionId/itemId作用域、source→snapshot索引、引用和整批事实验证，不改变title/role/date。严重职责、业绩、资质、招聘保证、单位/升降与跨项/跨section引用、合法首项后非法项均整份拒绝；有界结构修复最多一次且重新验证，不能因第二次结构合法放行虚构。方向安全表达是有限完整分句规则，不是广泛自然语言改写保证。

Key只请求Authorization，Provider请求级model/Signal/正文隔离，审计白名单、后端无业务持久化。真实HTTP证明两个并行Key/model/body/Signal隔离；完成后abortInFlight不误取消已完成请求。旧API02与新API13各自Provider held时第二429，失败503或客户取消ECONNRESET后Signal/监听清理、容量回收、下一请求200且maxActive1。

共享admission首红确实是旧API02和新API13在限制1、首Provider held时第二200/maxActive2，原件保全。唯一获准修复将incoming raw close释放限于raw.aborted，并监听reply raw close，保留onResponse和幂等release；未改变算法、旧DTO/SSE或超时。正式生成类型接线仅API package一行/锁该importer三行；Docker仅必要两COPY与deploy --legacy。隔离冷输入install/build/deploy及实际bundle短HTTP成功；真实Docker/Linux/SIGTERM仍NOT RUN。

QUALITY在ignored编译副本移除表达防线，同一47/19事实保留但新增签约职责反例从生产502变为200，真实拒绝断言失败/native1。五个自有装置失败仅fixture/模块路径/validator/metadata，原件保留，没有算生产红或累加主题。SPEC两个编码/属性装置失败也单列。首红、全部原件和既有日志提示均未抹去。

## root 同组合源码验证

root使用自己预先编写的三主题实际port0 HTTP→真实domain prepare/apply/build，在精确738fafd同树重放：技术与销售各200/2.1，完整正式Custom草稿通过validator；work3→snapshot0，来源facts/母版完整保持，主动选择hidden内容在成品可见。合法首项+非法签约职责后项整体502/无成品。合成Provider prompt没有未选sentinel或Key，native0。原件 `temp/resume-assembly-main/task7/cross-chain-combined.json/log/exit`；不冒称IDB、浏览器或真实厂商验收。

同组合真实Toast独立五个原assert也全部native0：unmount/manual/action释放句柄、默认4秒与8秒撤销、duration0持久保持。原始探针字节未改，原main3红/2绿与首全仓失败原件仍保留。详细G01独立报告另列。

root精确738fafd串行完整门禁，前后HEAD稳定且clean：

- contracts native0，82.7833329秒；log SHA `99054388c68ebcc59dfa5711a20f788a73e7689eb61eed0d511c33944206f79c`。
- TURBO_FORCE=true全仓check native0，658.6489766秒；log SHA `94563dceda83b92d57626d591a964c1801045ee9260f1a72651f512e70ea6677`。
- lint/typecheck/test/test:contract/build五phase9/16/17/9/8均全部成功、0 cached。Web56files/582、domain16files/295、local-data24files/209，正常20静态页，无Vitest未处理异常；既有PDF/JSDOM/Node日志提示如实保留。
- summary native0、diff-check0、status空；原件 `temp/resume-assembly-main/task7/combined-candidate-gates/`。作者/独立API的166测试、98契约与eval19及守卫移除证据另有原件，不重复计为更多主题。

结论：源审、独立有限正反控/真正HTTP取消与变异、root同源跨链及完整无缓存门禁均符合；候选可本地合入，新A/B各0。真正main同源contracts→五phase及关键行为仍须完成后才能记Task7接受、G01/EC/共享admission CLOSED、Task8放行。UI自动保存及AS矩阵、最终中文录屏、GitHub同步均待后续，未push/部署/Release。

root已核main/candidate clean并no-ff本地合入2d6fafa2da185a7ade78226d962e93b5c839ea56，first-parent25路径=21源/四报告、source对738fafd零diff、冻结身份保持；offline frozen install native0且无锁漂移。正常页面own服务已核PID/路径后停止，接下来精确main门禁及有限行为，仍不提前关闭登记项。
