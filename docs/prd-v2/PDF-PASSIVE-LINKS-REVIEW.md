# PDF 普通链接误报有限复审

日期：2026-10-22。范围：普通 PDF Link/URI 导入误报，不扩展其他解析策略。

## 结果与边界

**PASS / REVIEWED / LOCAL FIX COMPLETE。** 候选 `14246df4b217887bb8c678381fda8b25b7408a84` 仅修改解析器和新增合成回归测试。独立有限审查无 Critical/Important/Minor；候选完整 `pnpm run check` native 0。已本地合入 `1ac42bef64805312d9211f78f97045647ccbf467`，两个产品文件与候选逐字相同，冻结 contracts tree 仍为 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。合后主线完整 check 亦 native 0，五阶段 10/18/19/11/9，缓存 10/17/19/11/9；主线 Web 重建，相同输入的测试复用候选缓存。最终 74 工作树仅原三处历史 dirty，主仓和本批功能树干净。

本次不改版本、备份格式、AI、母版或业务数据，不执行/访问链接，不修改安装版或已发布 alpha.2。安装包更新、推送及发布尚未执行。

## 根因与实现

原对象图检查把所有 Annot 的 A 字段均当成恶意动作；常见简历电话、邮箱和网页链接也是 Link/URI，因此误拦。修复仅排除结构明确的普通 Link/URI：动作字典、URI 字符串或十六进制字符串、无 Next、无控制字符及首尾空白，协议限 HTTP/HTTPS/mailto/tel。URI 仅在内存校验，不返回目标或触发访问。

其余对象图继续遍历。脚本、启动程序、附件、OpenAction、AA、危险协议、未知动作和链式动作仍拒绝；大小/页数/对象数/递归深度及 PDF.js 二次检查不变。

## 证据

- 新测试先运行旧规则：两项普通链接正例因 annotation:action 失败，原红保留；改后解析器定向 12/12 通过。最终新增五项测试覆盖普通/压缩对象、字面/十六进制/间接引用 URI、危险或畸形链接、链式及主动动作、真实 loopback HTTP canary 零请求。
- 独立复审实际重跑新增 5/5 native 0；额外八个合成负向均 SECURITY_MALICIOUS_DOCUMENT/native 0。报告 SHA256 `d5dfc615a70f2bb0b085fea0f5480b6fedaf4bfc47ef65317f466a1f22be8491`。额外测具由复审者运行后删除，仅保留报告叙述，不能称原脚本可重放。初轮 Windows ESM 路径错误不计通过。
- 主持按用户指定本机文件，经正式 API03 multipart 入口及 API03SuccessResponse 校验，HTTP 200、1 页、1517 文本块；仅 PARSE_FILE_ORDER_UNCERTAIN。未调用 AI、未建母版或写业务库；文件及正文未复制到仓库，未进入 Git。
- 首次 lint 控制字符正则规则问题及新测试可选类型问题已修。新工作树首次包级检查还暴露未先构建的 domain/dist 依赖和 API13 变异测试缺 apps/api/dist；原红保留。补齐构建后完整标准门禁通过：后端 173、前端 714、桌面 56 测试；五阶段任务数 10/18/19/11/9。

主持原件在 ignored `temp/windows-desktop-host-review/pdf-passive-links/`，含 independent-review.md、real-api.json、red.log、candidate-check.log 及 main-check.log。功能树 `temp/pdf-passive-links/` 保留其余首红和定向日志。不冒充原生安装 UI、完整导入建档或新安装包验收。
