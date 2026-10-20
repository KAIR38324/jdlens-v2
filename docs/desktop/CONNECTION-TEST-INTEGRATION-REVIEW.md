# 设置页连接测试错配：有限集成复审

2026-10-21。真实已安装c031候选人工冒烟返回VALIDATION_SCHEMA，requestId为e1da02ca-8c86-4d41-97cd-ac30b9d3be03。前端settings-connection-test-v1与实际API-01仅支持的2.0.0-prompt.1错配；不能当作合成Key无效而忽略。

候选37ec8e4c8d51e2a2d824324358e60a85dbcf0db4，基点e989a253ac65d9d116e497f78953785d8b99ed46，两个提交c510a08（修复/回归）及37ec8e4（测试资源/缓存输入）。仅5文件：前端版本标记、既有隐私断言的预期版本、新实际API测试2项、Web workers2/min1、Turbo实际API输入。没有后端放宽、契约/依赖/锁/版本变化；原exact wire keys和无业务正文断言保留。

## 实证

- 作者真实前端函数→生成client→Fastify/schema/API01正控在旧值下VALIDATION_SCHEMA红；严格拒绝旧标记反控绿。修复后实际API2项及设置/受保护Key相关共28绿。
- 最终正常Web命令lint0、typecheck0、73文件711测试0/116.427秒；普通生产build0/115.445秒。Web无test:contract脚本，组合root门禁仍须运行。
- 默认并发先因旧隐私预期1失败，更新唯一预期后另次3处超时/异步等待失败；原件保留。同源、原断言/时限/零重试在workers2/min1下711全绿，遂固化该上限。没有通过延长预算或skip放行。
- Turbo实际dry保持^build/build依赖，390输入/58 API项，包含API01、app、provider和manifest，后端变更不会遗漏在本回归缓存输入之外。
- 非作者gpt-6-luna有限复审无Critical/Important/Minor生产发现。实际2绿→只把常量撤回旧值，1红1绿、红为VALIDATION_SCHEMA→finally逐字节恢复→2绿；原生码0/1/0，HEAD不变且clean。旧报告schema缺失残留及主仓计划定位误差已在v2元数据纠正，原报告和测试日志保留，未为纠正元数据再跑测试。

独立v2报告位于功能树ignored `temp/connection-contract-review/independent-review-v2.json`，SHA256 61a2dd0f3f134ead741f3dcb0fef66674b29da168bac8de4f057afbb7a0b5f50；原命令转录明确为已执行内联命令的记录，不冒充另次执行。主持全文核报告、日志、命令转录及24输入/输出绑定零异；收据主仓ignored `temp/windows-desktop-host-review/connection-contract-review-accepted.json`。

## 集成与边界

主持接受本次有限源码review并本地合入main **91e09d850183c046dba489558f0c0a74d57c78d4**，first-parent仅上述5文件；候选树clean STOP。**组合main门禁、新来源fresh包、真实覆盖及发布仍待完成，本报告不是整个桌面或发布PASS。** c031旧包和离线频道继续暂停，不得上传；新包必须独立绑定来源。
