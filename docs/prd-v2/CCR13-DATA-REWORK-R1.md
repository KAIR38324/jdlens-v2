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

## A01直接回归：旧Web测试初始化兼容

作者eeab952精确四文件补丁后两包八gate与Web lint/typecheck均0；首次Web全test真实exit1/540项528绿12红，原件作者temp/ccr13-data/a01-web-test.log/.exit保全。root读首红及旧data-backup.test.tsx前82行：vi.hoisted KEYS字面量仍仅旧10，reset未建立Custom map，而exportEntities逐当前11集合读取，line64 undefined.values；不可改生产绕过缺map。

有限追加授权唯一apps/web/app/__tests__/data-backup.test.tsx的KEYS字面量加一行customResumes；原SHA `ff31dab464d7734f3988b999ea1279f9775acfe35736c4a305014880cc1b0cb0`。旧10/map初始化、全部16cases/assertions/fixture/timeout与WR03无效非null manifest要求不改；不使用空fallback掩盖遗漏。完整单行diff/新SHA由root核后独立test(web)提交，仍不是候选PASS。其他旧Web test未授权。

root已读实际单行diff原件SHA `0eea6ca3e224dded548ef548334f821c4d9cfee415aad13d09ea5b4720531bf2`，现场核新文件SHA `dcee17aa20d78ae8ee0a0883a812475fae85cfbefd17a99a8a347a9c996ee12c`，符合精确补强/旧断言不变。作者原eeab952正常Web build实际74.303s exit0/19页，仅程序构建，不替代首次Web test失败或浏览器。Task4有限Web许可闭集为前三字典/一个E2E调用/一个KEYS setup共五文件，不授权其他旧Web变更。

## A02：合法2.1可选集合缺省误拒

SPEC独立七主题中S1–S6已实证通过（合法V1旧十实体/索引/checkpoint、旧包、重复/后编辑、来源决策、混合往返/删除历史、有限损坏阴性），S7真实red。冻结current BackupPackage entities.required仅旧10，Frontend TRD §14.4:642明确新集合可选；缺省不得伪声明文件/count/hash，原始签名/图验证成功后补空。domain backup.ts固定2.1全11和local-data backup.ts固定文件/count闭集造成合法原始十集合2.1 ZIP拒绝。

root随后从批准原2.0夹具独立原生构造2.1 raw十集合/checksum/文件，无Custom/entity/count/hash声明；current Schema valid=true，inspect实际false、三个缺Custom文件/集合/count错误。root temp/ccr13-data-review/optional-root-executed-first.log/.exit1、optional-root-first.json/zip保全。此前root fflate依赖定位导致suite未执行属harness，optional-root-first.log/optional-suite-first-source.ts保全，不计第二产品失败。

返原作者在已授权domain/local-data写域最小修复：导出默认仍十一显式集合；验证/inspector按raw是否声明可选Custom选择实际10/11，旧十始终必填，缺省却伪文件/count/hash拒绝；保留原2.0检查和invalid raw非null、未知版本/Checksum/图/事务回滚。成功全部原包检查后才normalize。增加有限缺省合法merge/replace与伪声明阴性。作者既有missing-custom负例仍有Application live悬挂，应保留拒绝/补dependency明确oracle，不把悬挂世界误判合法；仅自有新测允许校正命名，旧断言不动。生产修复分域独立提交、final门禁/报告clean后仅A01/A02及直接回归复核；不扩冻结契约或Task5。
