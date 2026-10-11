# CCR-13 Task6：旧简历库测试 double 的有限适配批准

日期：2026-10-11。裁决人：永久主持/集成负责人 `/root`。状态：**APPROVED，仅以下测试装置适配；不是功能候选PASS**。现有用户批准的CCR-13与本地独立复审授权足以执行，无须产品负责人再次批准。

唯一允许修改文件：`apps/web/app/__tests__/resumes-library.test.tsx`，由Task6作者在其独占 `codex/resume-assembly-ui` / `C:/Users/KAIR/.codex/worktrees/resume-assembly-ui/JDLENS-V2` 执行。root不共写作者树。原工作副本SHA256：`e82c4d5d2fbfd62ec8b1fa27105b9d2078a4c7ec4bb62428267872f708ff63b2`。

## 已核实的具体失败

旧gateway double第59–62行把所有非`resumes` collection映射到`resumeVariants`。新三类库合法调用`list('customResumes')`后，在旧带Variant的两个场景误取得Variant，正式2.1 Custom校验正确拒绝。不能为测试装置放宽生产校验或把Variant冒作Custom。

作者首有限运行实际native exit1，原10例中8通过、2失败；失败于原322/358行等待母版名称，真实DOM持续报“自定义简历未通过正式2.1校验”。root已完整读取首raw log、exit、HEAD、source SHA与原测试，并现场核首原件/作者当前文件/main三份SHA完全一致。证据作者 `temp/ccr13-assembly-ui-author/legacy-library-first/`，起点HEAD `38e9c6ca0c7914baa813641ae85e1dbda2a8125e`，并非已提交生产候选。

## 精确获批变更与门槛

仅改gateway double的两个arrow function返回表达式，参数及其余代码保持：

```ts
// list(collection)
collection === "resumes" ? [...stubs.resumes.values()] :
collection === "resumeVariants" ? [...stubs.variants.values()] : []
// get(collection, id)
collection === "resumes" ? stubs.resumes.get(id) :
collection === "resumeVariants" ? stubs.variants.get(id) : undefined
```

所有原10个案例、断言、fixture、CAS/依赖删除/undo逻辑、测试配置、skip/retry/超时原样。不得顺带更改其他mock或exportEntities；新Custom覆盖由作者自有新测试承担。适配不改变旧业务验收要求。

保全首失败；改前若受测生产文件仍匹配首SHA则留原件，改后同一有限运行保全生产SHA、raw log/native exit，不能同时改生产制造绿。测试装置适配单独Conventional `test(web)`提交，与生产/新测试及交付报告分开。最终Web四gate、完整diff与clean候选仍必需。

独立SPEC、QUALITY与root须逐项验证只此两表达式差异、其余旧断言与旧162保护路径保持。root身份检查将此唯一有据例外单列，不能把它记录为“所有旧测试SHA全同”，不能放开其他旧文件。若出现额外真实旧断言冲突，先给root具体首证据，不自动包含于本批准。
