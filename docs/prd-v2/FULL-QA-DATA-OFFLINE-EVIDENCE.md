# 本轮数据与离线浏览器证据

日期：2026-10-08。主持人只编写新测试，生产修复由独立作者完成。合成数据，无真实 Key/Provider。生产 Web 基线 `15893ac`；追加测试实跑时 main 已至 `8c15d59`，期间 Web 生产代码零变化。

- 新测试 `apps/web/e2e/full-qa-data-offline.spec.ts`，完整第三轮命令 `pnpm --filter @jdlens/web run test:e2e -- e2e/full-qa-data-offline.spec.ts`：3项2绿1红、exit1。Web专用生产构建已先完成；NO_PROXY设置并清空HTTP_PROXY/HTTPS_PROXY/ALL_PROXY。
- T27：真实UI导出ZIP、损坏包与未知版本拒绝且DB零写，合法检查零写，replace事务中实际IDB put注入QuotaExceededError；执行哨兵为true、完整旧Resume行与新版正文不变、刷新仍一致。1/1、exit0。前两轮错误为保存状态/通知角色定位，最终依据实际alert与注入哨兵修正；未更改产品或放松回滚断言。完整关联图恢复还有数据库层哨兵，不能用本单实体UI例冒充完整新profile图。
- T29本地闭环：真实SW控制、在线预热本地PDF引擎/字体；离线修改保存revision、重载、预览、下载PDF并检查PDF结构和导出正文、重新联网后完整旧行不回滚。三轮都通过，最后1/1、exit0。
- **QA1-A07 / A / 开放**：离线选择PDF后“开始解析”仍enabled，点击尝试 `/api/v2/files/resumes:parse`。PRD F14离线表与Frontend TRD §6.14要求服务端文件解析禁用、不排队。第二/三轮稳定同一缺陷；为排除异步任务启动与联网时机混淆，最后单例等待“导入失败”在离线期间出现后才恢复联网，仍仅按钮禁用/零请求两断言红，exit1；联网未增加请求、Resume为空。该证据是离线尝试请求，不宣称成功外传或自动排队。原红测不得削弱；独立修复后再全量回归。

尚未裁决全项目PASS。最后全仓无缓存门禁与完整浏览器回归必须覆盖最终合并主线。
