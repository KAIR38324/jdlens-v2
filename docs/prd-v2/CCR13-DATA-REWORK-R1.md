# CCR-13 Task4：A01 全仓类型兼容最小返修

日期：2026-10-11。root登记实际A，当前候选不可合并；不开始Task5。

作者clean候选0ceaefacf989774b450d11e85f9afd67c8a9f147，root精确生产组合f4e9a22e87a56eeadc68a461f1ab5267193937c2。独立三主题公开gateway通过，两包八门禁全0、contracts82.243秒exit0；TURBO_FORCE根check78.468秒exit1，Web build类型检查失败，未完成后续全仓阶段。原件root review树temp/ccr13-data-review/gates/root-check.log（245–251）、results.json/tested-head.json全部保全。身份检查及源码clean/a289符合，不能代替完整门禁。

## 登记A01及有限额外写域

三处旧Record<EntityCollectionKey,string>缺新增customResumes；第四处旧E2E完整EntityCollection helper收到raw BackupPackage.entities的可选custom属性。root明确返原Task4生产作者，在其独占resume-assembly-data/codex分支收口，禁止审查者代修。

| 文件 | 起点原文件SHA-256 | 唯一授权变更 |
| --- | --- | --- |
| apps/web/app/app/data/_components/BackupPanel.tsx | 278e1515526b8d9b80710c366e286d302bedcc116c2718221b10ce078677c1a2 | COLLECTION_LABEL加customResumes: 自定义简历 |
| apps/web/app/app/jds/_components/JdsClient.tsx | b618500e0db95a77a5e7b29943271e2b375287d4ddcbcb67848fbaecbdd9f93a | collectionLabel字典加同一标签 |
| apps/web/app/app/resumes/_components/ResumesClient.tsx | a9b54170b305a1a72efc97399a2520c75eca70e4c47c23e5fa0e23b9527ac20b | collectionLabel字典加同一标签 |
| apps/web/e2e/full-qa-offline-restore.spec.ts | 3fd7a3cec42f94f2f48859345ebadef293137821de21eb9974d7c33cfbf1393c | 唯一missingDependencyZip调用以emptyEntityCollection与已验证manifest.entities构成完整输入，必要增加domain导入 |

第四处仅类型适配，不改任何旧assertion、case、fixture、helper强类型、timeout、skip或浏览器预算。不能缩小collection key、改Partial标签字典、any/cast假称原包完整。保持raw旧2.0包先验后normalize；invalid原manifest不能洗checksum或伪造合法结果，旧WR03无效包仍有可读manifest的语义不变。原六旧local-data精确批准SHA继续有效，其他apps/旧tests仍只读。若采用不同API类型方案，先给root精确diff和runtime一致性证据再裁决。

此有限接线属于Task4直接兼容，Web独立fix提交与领域/本地数据提交分开；不写Task5编辑/预览或Task6库/创建。作者保全四原SHA、交完整diff/新SHA由root核精确闭集，运行domain/local-data及Web各lint/typecheck/test/正常build实际命令，报告另提交clean候选STOP。SPEC继续原有限探针并在新候选复核本登记项/直接回归；QUALITY待规格收口。root新候选重跑契约与无缓存全仓，全部必要门禁后才可能裁决PASS和main合并。

未推送、部署或Release；未运行浏览器/AS01–20。用户持续开发授权已覆盖该实际兼容修复，不再索取重复启动或批准。

## root精确补丁核对（不代表门禁通过）

root已完整读取作者四文件diff原件SHA-256 `c1641984f4c5078cb808c571bcd64c6b15cf788b51af489f13926da125716fe7`，现场实际修改闭集恰为上述四文件；三个字典各仅一行、E2E仅一导入和一次完整输入组合，全部原断言/强类型helper不变，符合有限授权。新实际文件SHA如下；再变须给新有限diff，不能沿用授权。

| 文件 | 核对后SHA-256 |
| --- | --- |
| apps/web/app/app/data/_components/BackupPanel.tsx | 775969f30f5957e3b9a6214cda5f63f478bee760b8fd8aec2f33c4384ed36a02 |
| apps/web/app/app/jds/_components/JdsClient.tsx | caea3e9fb6037b42a05b789cf2b6743b998ceff33f235fa62dfd9ae4a192afcb |
| apps/web/app/app/resumes/_components/ResumesClient.tsx | 01e14a53402be58bc1528f4db5c809d2453ad545167ce73893a70c973329e6b1 |
| apps/web/e2e/full-qa-offline-restore.spec.ts | 48a85a7be94fa8fec2f2b47dffdeb4129ff518fb6b14f3d9eb56c308b10feb90 |
