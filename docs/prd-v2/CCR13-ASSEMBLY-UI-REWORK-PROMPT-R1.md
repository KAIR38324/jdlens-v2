# CCR13 Task6 R1：A01 撤销删除覆盖投递新编辑

ASSIGNED，2026-10-11。原作者 /root/resume_assembly_ui_author 继续独占 C:/Users/KAIR/.codex/worktrees/resume-assembly-ui/JDLENS-V2，codex/resume-assembly-ui，起点 clean 5a07eb8574b5a29bab022eec8066f3ed22c0308d。其他人在各自独立树复审，不回滚其编辑。root唯一集成裁决者，SPEC测试作者不实施自己的生产修复。

## 已登记 A01（用户已授权的最小生产修复，无须再询问）

独立SPEC实际 ResumesClient + 两公开BusinessGateway/fake-indexeddb证明：Custom关联投递 company=SPEC原公司、notes=SPEC删除前备注；UI“保留资产快照后解除关联并删除”，投递rev2脱离；另一连接CAS成功保存rev3 company=SPEC独立新公司必须保持、notes=SPEC独立新备注必须保持；点击Undo，当前ResumesClient370–382读取新meta却回写整份旧entity，rev4恢复旧公司/备注且无alert。root已读真实probe source、raw阶段结果和native1，不以测试数量放行。证据在SPEC temp/ccr13-assembly-ui-spec/probe-fourth-results.json / probe-fourth.log/.exit/.json；精确源码候选仍与5a07全同。

修复要求：Undo不得覆盖删除后成功保存的任何业务编辑，不得用读来的当前revision授权回写旧body。正常无并发编辑Undo仍能恢复目标和关联。若关联已变化或投递已有新编辑，可以明确提示撤销关联冲突并保留当前记录；若只恢复了资产，必须如实显示部分完成及可手动重新关联。采用保留当前字段的定向恢复也须保护用户新简历关联，不能盲覆盖。不因纠错扩上游gateway/契约或重构任务流程。

## 唯一允许写域与验收

- 生产仅 apps/web/app/app/resumes/_components/ResumesClient.tsx 的Undo路径及必要局部错误提示；不改已通过组装runner/方向/投递格式/Task5渲染。
- 自有新增 apps/web/app/__tests__/assembly-assets-undo-rework.test.tsx：有限登记语义（并发保存后的全部新字段保持，普通Undo仍可用），真实公共gateway/两个连接及真实ResumesClient；先保留同源red，再最小修复同主题green。不得改变既有或独立SPEC断言；不扩词表/无界矩阵。
- 仅追加 docs/prd-v2/CCR13-ASSEMBLY-UI-DELIVERY.md 的R1实证段。生产、自有test、报告独立Conventional提交。其他生产/旧test/assertion、contracts/client/domain/local-data/API/锁/配置/renderer/PDF/主线状态禁止写；原获批旧double例外不继续修改。
- 固定clean生产+自有test HEAD，从根串行Web lint/typecheck/test/正常build，每步完整raw log、真实native.exit、起止HEAD/status/times；保留首次失败，最终旧10library测试应仍通过，不改其断言。报告提交后源码对受测HEAD零diff/许可域证明/clean精确候选STOP。

只修A01及直接回归；无服务/browser/main合并/push/发布/Task7。完成交独立SPEC登记项复核→fresh QUALITY→root实际浏览器/门禁；作者不得自行关闭A01或记录PASS。
