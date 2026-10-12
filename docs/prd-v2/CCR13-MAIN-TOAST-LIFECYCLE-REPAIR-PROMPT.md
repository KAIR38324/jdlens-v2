# CCR-13 主线门禁 G01：提示消息生命周期有限修复

ASSIGNED。fresh唯一生产作者在`C:/Users/KAIR/.codex/worktrees/toast-lifecycle-repair/JDLENS-V2`、独占`codex/toast-lifecycle-repair`、clean起点`1c22eb6b453254d27148a5f8d6b0f966b1bcb366`。其他人在各自工作树，不回滚别人。root负责独立复核、集成裁决/本地合并，不由作者自裁PASS或关闭登记项。

先完整本树AGENTS、PRD-P00、Frontend TRD/M0冻结、批准CCR13、主仓主持手册/最新状态与本提示词，按systematic-debugging和test-driven-development先看真实红再最小修复。禁止参考旧JDLENS。当前不是Task8，不启动方向UI或改变任何新需求。

## 已复现有限问题

EC候选7083825完整无cache门禁native0，但真正main1c22eb6 contracts88.661s/native0后整仓check291.656s/native1。55files/572业务assert通过，却有真实未处理`ReferenceError: window is not defined`：React resolveUpdatePriority→Toast.tsx:42 setToasts→:58 Timeout，发生于data-backup.test.tsx环境关闭后。两个domain源是main唯一代码增量，Toast/该旧测试与此前接受main均零diff；不虚报首次main全仓通过。

root完整读原component100行、旧backup cleanup与工作中的component退订模式，独立ignored五个实际组件主题首次实跑3红/2绿：unmount、手动关闭、动作后均仍留1个timer（期望0）；原4秒自动关闭、8秒撤销窗口和duration0持久通知语义正控。原件主仓`temp/toast-lifecycle/root-independent.test.ts`、root-vitest.config.mjs、root-red.log/.exit，实际Vitest五assert已执行、native1；pnpm失败后的“Command vitest not found”尾注不是0-test装置失败。原主线失败原件`temp/ccr13-expression-compat/main-gates/`完整保全。root已写复现，无生产修改。

## 唯一允许范围

- 生产仅`apps/web/app/app/_components/Toast.tsx`：取消该Provider拥有的延迟任务，在unmount及已dismiss/动作结束时释放；保留通知外观、status/alert、callbacks、默认4秒/动作8秒、duration0、最多4条、toast options/interface和正常撤销效果。不通过test环境特判、吞全局error、加延迟/timeout、skip、改旧assert解决。
- 自有新增`apps/web/app/__tests__/toast-lifecycle-rework.test.tsx`与自有`docs/prd-v2/CCR13-MAIN-TOAST-LIFECYCLE-DELIVERY.md`；先真实test red再production、test与报告独立Conventional commits。只该树offline frozen依赖和本地提交。现有tests/setup/vitest/根配置/Next routing/config/build behavior/API/所有packages/契约/锁/主仓状态只读，其他路径零diff。
- 不移入EC未交付源、不写用户浏览器/IDB、不长期服务，不merge/push/部署、测试作者不自行裁决自己的生产修复。

## 验证与停点

自己的有限组件生命周期红绿及原默认时间/动作/持久正控；Web lint/typecheck/test/build，完整旧55files/572断言不变，旧backup及Undo实际继续运行且无unhandled error。原始stdout/native exit/精确受测HEAD/原件SHA/保护源码diff和首次失败全保留；全部源码在最后门禁前原子提交，报告仅doc另提交、source零diff、clean停写。不跑root全仓或重做已关闭Task6审查，不扩无界计时器/fuzz。发现真正其他相关问题只交root有限复现。root随后在自己ignored独立五assert与完整源码/默认时间/动作核对，再运行候选及真正主线必要门禁，只有root可关闭G01和EC主线接受。
