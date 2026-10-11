# CCR-13 / Task6：事实组装与资产管理界面

状态：ASSIGNED / 实施已授权（2026-10-11）。Tasks1–5已独立接受、本地合main且实际主线门禁/浏览器通过；root现在分配fresh作者，继续已批准CCR-13，不等待再次许可。

- 唯一工作树：C:/Users/KAIR/.codex/worktrees/resume-assembly-ui/JDLENS-V2。
- 独占分支：codex/resume-assembly-ui；精确已验收main起点38e9c6ca0c7914baa813641ae85e1dbda2a8125e。
- owner：fresh /root/resume_assembly_ui_author。你不是唯一在仓库工作的人；其他人各有独占树，不回滚/覆盖其改动。root只维护main主持记录和自己的独立审查树，不共写你的生产树。
- managed创建e8d796a6已completed/attached；本树frozen offline安装session9464实际exit0/34.3s、开始结束sameHEAD/clean，锁无改动。证据temp/ccr13-assembly-ui-author/install-{before,after}.json、install.log/.exit。
- 本分配覆盖起点中旧PREPARED文字。完整读取主仓此提示词，再按本树权威资料执行；不要为同步主持状态自行merge main。root现独立review树ccr13-assembly-ui-review刚完成准备，SPEC/QUALITY尚未派工，不能自裁集成PASS。
- 只本Task6、自有有限真实组件/runner红→绿及最终Web四gate、本地Conventional生产/测试与报告分开提交，clean精确候选STOP。不得启动Task7/8、服务/browser、merge/push/部署/Release。

直接上游：Task5 root候选ba4b08d、main mergeeeb68cc，受测main3d7380f契约87.397s/全仓462.001s五phase零cache/276domain554Web/19正常页/身份0；实际mainbrowser/save/reload/Letter真PDF/备份隔离通过。Task5-A01已关闭，旧renderer/PDF/purepaginate/十五模板和旧断言全部只读，不重启前置深审。

## 写域与前置

必读本树AGENTS、完整PRD/Frontend TRD/冻结报告/批准决策、RESUME-ASSEMBLY-PRD/CCR13、Task1–5交付和独立结论；共享DTO只从正式2.1入口引入。修改路由前完整读安装Next16的page、layouts-and-pages、server-and-client-components指南。不是独占全仓，不覆盖其他树，不读旧JDLENS。

只允许Web的resumes/assemble新路由和自有组件/runner、resumes库与library-view、新类型投递选择/引用与显示，必要现工作台导航/恢复入口及自有单测和CCR13-ASSEMBLY-UI-DELIVERY.md。禁止contracts/client/domain/local-data/API/锁/根配置/renderer/模板/purepaginate/PDF引擎、旧测试断言削弱、main/主持状态/历史报告。上游接口缺口报root，不私改生产边界。作者不merge/push/自裁PASS或启动长期服务，3100/4010浏览器由root串行调度。

## 完整流程

1. 先写有限真实组件/runner测试，留红→绿证据。库有“新建自定义简历”，母版有“用此母版组装”；无母版提供新建/导入入口。使用独立assemble路由，已有任务ID可恢复；预选母版来自安全ID参数，不在URL放简历正文/Key。
2. 第一屏名称/来源/选择卡片/明确“按原文生成并保存”可操作，不用强制步骤向导。名称trim后1–200，同名允许；来源默认排除归档，切换有选择重置说明。基本姓名/联系方式原文保留；summary可选。工作/项目/教育/技能/证书/奖项/语言/自定义完整条目卡按原顺序，机构/岗位/日期/摘要可见、原文可展开，各组全选/清空/已选数；默认可见内容，隐藏内容主动勾选后成品可见。
3. 至少一个非基本内容，不拿母版完整性校验强迫额外经历。方向使用常见职能+具体岗位+可选行业/自定义，可折叠且可跳过；此Task只保存方向、不发AI请求。Task8后接可选AI，当前不得做假的已可用AI按钮/模拟生产改写。
4. 调domain原文组装与正式generated任务、gateway原子提交，不在组件直接Dexie。任务/result ID一次固定；source快照和inputRevision/请求绑定由上游正式规则驱动。未完成事务不跳转、不Toast“已保存”；持续错误区和明确重试保留已验证结果/名称/勾选。成功仅新增CustomResume，提供查看/继续编辑/导出，预览可跳过。
5. 草稿随有效输入更改保存，允许空名称/无来源/无选择。草稿写入失败必须可见，离开时采用既有UnsavedChanges/导航确认，刷新恢复保持同任务ID。选择/方向/来源变更与取消使当前run失效且abort尚在进行的提交；错误重试和同run重复完成不多建资产。新任务同名可新建，不以名称做幂等键。
6. 来源发生更新时明确继续原快照或重新载入重选，确认绑定最新revision并在保存事务里重检；归档/删除期间明确提示，不静默选另一个母版。已存版本永远不被母版更新或重载改写。
7. 库明确母版/JD岗位版本/自定义版本三类，按实体collection/kind分派，展示名称/来源/可选方向/内容概况/更新时间。搜索、重命名、复制（新ID、来源历史保全）、预览/编辑/导出、归档/恢复、删除/影响确认/撤销走Task4/5接口；不把parentResumeId判断作为类别，不把Custom保存成母版。保留既有列表返回query/filter/scroll UX，新的filter值只扩本地界面快照。
8. 投递选择器可选择Custom，与旧Variant live引用互斥，升级版本和生成customResumeSnapshot走正式domain/gateway。删除后历史名称/方向/内容可显示，旧linkedAssetSnapshots枚举和T19行为不改。不扩Custom为旧JD匹配或面试输入，相关菜单按原母版规则。
9. 复用既有纸/墨/朱砂tokens、Field/Dialog/持续错误/live反馈/键盘语义。desktop/tablet/mobile名称、checkbox、展开、方向、生成、恢复均可操作，合理窄屏换行；checked不是颜色唯一提示，错误与已保存状态可被辅助技术读到，无横溢/布局跳动/強制淡出。减少动效与原scroll恢复继续适用。
10. 测试正例与保存失败/取消/切输入/双击/恢复/source更新、独立来源零写；只填方向无请求。执行Web lint/typecheck/test/正常build，不能将组件mock当真实浏览器验收。若获root一次性浏览器端口授权才做有限三视口自检，归还端口。
11. 实现/自有测试与报告分开Conventional Commit，完整允许/禁区diff与真实失败/最终门禁证据，clean精确候选停写。独立规格→质量→root视觉/行为/门禁后合入；Task7/8不由本作者自行启动。
