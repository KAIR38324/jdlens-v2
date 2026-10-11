# CCR13 Task6：已登记 A01 的独立 SPEC 定向复核

ASSIGNED，2026-10-11。owner /root/ccr13_assembly_ui_spec_review 仅独占 C:/Users/KAIR/.codex/worktrees/ccr13-assembly-ui-spec/JDLENS-V2，codex/review-ccr13-assembly-ui-spec。root 已在原 clean 报告 57c6e7dd3fe5cded08aefe24e551d35663ce8ebd 上显式组合原作者 R1 clean 候选 5afc2da80eefb63877d2c28043c9a6b05d37b6af，组合 HEAD 249f524f1255e3d6905095b2a8c30c6cad45dfd3，apps/packages/锁/根配置对作者零 diff；原首红和报告不得覆盖。主仓本文覆盖本树旧分配文字，不自行 merge 主仓。

你不是生产修复作者；其他人各自独立工作，不回滚其编辑。仅本树 ignored 定向探针与 CCR13-ASSEMBLY-UI-SPEC-REVIEW.md 追加章节可写及 Conventional 报告提交。生产、所有既有/作者测试断言、契约、锁、配置、main/状态均只读；不合主线、不 push、不服务/browser，不自裁最终 PASS，不扩原八主题或 Tasks1–5。

读本次主仓提示词、R1 修复提示词、原 SPEC 报告、作者 DELIVERY 第86行后与精确 R1 diff。原作者生产96d3e7bb仅 Undo 固定期望 revision 与可见部分恢复；自有新两主题 a0d949bf；作者四 Web gate 0、572/20 是输入，不替代独立证据。

只复核登记 A01 及直接回归：

- 保留原 S8 的真实 ResumesClient 与两个公开 gateway 数据库连接，UI 快照解除删除后 peer CAS 成功编辑，再 Undo。原公司/备注的新值及完整 peer 保存记录必须保持。另一个直接分支覆盖 peer 改为另一 Custom live 引用：不得被旧引用覆盖。用真实 gateway 的完整实体深等（含业务字段和 live 引用），不用弱化断言或仅检查 revision。
- R1 经 root 批准可以拒绝撤销关联：允许等待“原关联恢复或持久可见冲突”结束，但后续成功记录的全等/新公司备注/新关联保护断言保持。若只恢复资产，必须实际看见资产已恢复、撤销关联冲突及手动重新关联的持久 alert。不要依旧只等待重新关联，误把已批准安全拒绝当超时。
- 无后续编辑时普通 Undo 仍恢复目标及原关联、原业务字段；原 Variant 与母版删除直接受影响路径有限核一次，不重做完整旧 CRUD 矩阵。后续 CAS 竞争不得使用 fresh current meta 授权旧 body 回写。
- 独立核 R1 唯一三个路径、原16自有测试不改、获批旧 double 两表达式例外不扩大；其他161旧支持/27renderer/冻结 a289保持。

独立定向新探针先保留源码/完整 raw/native.exit/阶段实体/HEAD/status；装置错误与生产失败分开记录。从本树根串行 Web lint/typecheck/test/正常 build，固定 clean HEAD、每步完整原始 log/native.exit/UTC/前后身份。不跑 root check、contract generate 或 browser；root随后负责全仓与实际主线门槛。

报告只追加登记项结果、直接回归、真实命令/精确候选/NOT RUN。原首审 CHANGES_REQUIRED 保持历史，新增章节区分“本次登记项证据符合”与 root 最终集成裁决；仅报告提交，生产对作者零 diff、受测源码零 diff、clean 精确 HEAD 后 STOP。存在同一实际数据丢失则报 root，不能因轮数放行。
