# CCR-13 PDF-DECOR-01 装饰字符修复候选

2026-10-12，作者 `/root/pdf_decoration_repair`。状态：**候选交付 / 等待独立集成复审**，作者不裁决 PASS、不合 main、不 push。

独占工作树 `C:/Users/KAIR/.codex/worktrees/preview-pdf-decoration/JDLENS-V2`，分支 `codex/preview-pdf-decoration`。起点 `b5f472f477fc9c888119d077b0bb675c3a732e95`，生产提交及精确受测 HEAD `6fe54831a206a1700992effd988ea6bb59887cbd`。本报告另作 docs 提交；受测生产源码不变。

原 AS-18 的 arch-blueprint A4/Letter 无法下载，真实模态错误为“以下字符不在内嵌字体子集内，无法导出：✚。”。该字符来自 `ArchBlueprintTemplate` 的 `BlueprintHeading`：`h2 > span[aria-hidden=true]` 的单独装饰十字；可见 DOM 快照此前把它作为正文编码到既有字体子集。首红重放保持原下载、页数、纸张、60 事实与 Tj 断言及 60000ms 预算，两案均复现该错误，绝非增加超时可关闭。

修复仅在 `preview-layout.ts` 字符遍历增加 16 行：限定 arch-blueprint、直接 h2 下的 span、显式 aria-hidden=true、无子元素及完整文本为单个 ✚，按当前字符 Range 的可见纸页几何与颜色输出两个实心矩形组成十字。坐标沿用实际纸页和 zoom 归一，继续经过边界检查，装饰不会进入嵌入字体的正文字符集。其他 aria-hidden 文本、混合内容、未知字形、普通用户正文的 ✚ 和其他模板的匹配元素均保持原文本与 `PdfUnsupportedCharsError` 预检。没有全局删除符号或省略隐藏文本，也没有新增独立分页或回退旧纯模型引擎。

新 `preview-pdf-decoration.test.ts` 使用真实蓝图模板 markup 与明确标注的受控单测几何，六项分别覆盖矢量十字/正文、正文同字符拒绝、其他 aria-hidden 文本保留、混合与未知装饰拒绝、普通符号与其他模板拒绝，以及 zoom 字节一致。先红：2 预期失败、4 通过，native 1；实现后全部绿。

| 验证 | 精确结果 / 原生退出码 |
| --- | --- |
| offline / frozen install | 462 reused、0 downloaded；0；锁文件无变更 |
| 起点 normal build | 0，20 routes；E2E / NEXT_PUBLIC_JDLENS 标志实际缺失 |
| 新 unit 首红 | 2 failed / 4 passed；1；装饰仍进入正文与 unsupported 字体错误 |
| 起点原 arch 两案首红 | 2 unexpected / 0 skipped / 0 flaky；1；125.819s；两份同 ✚ dialog/trace 保全 |
| 修复后新 6 + 旧 PDF 20 units | 4 files / 26 tests；0；旧 snapshot 5、lifecycle 1、pdf-export 14 原字节原断言 |
| 精确 6fe Web lint / typecheck | 0 / 0；5.127s / 4.128s |
| 精确 6fe Web 完整 test | 62 files / 633 tests；0；38.306s wall time；既有 ats-minimal fallback stderr 单列 |
| 精确 6fe Web normal build | 0；59.121s；20 routes；真正 Remove-Item 清标志，receipt 空数组 |
| 原 arch A4/Letter + inkline-ats A4 | 3 expected / 0 unexpected / 0 skipped / 0 flaky；0；JSON 19.505s，command wall 21.435s；1 worker / retry0 / 60000ms |
| pypdf 真实下载解析 | 0；三份全部 60 事实恰一次、双语姓名、每页非空/两嵌入字体/零图片；不以作者 Tj regex 代替此佐证 |

蓝图 A4/Letter 均 4 页，纸张分别 595.28×841.89pt / 612×792pt；ATS A4 为 3 页，595.28×841.89pt。原浏览器测试同时验证 PDF 页数等于实际稳定预览页数，全部 12 个标题与 60 事实保留。三 PDF SHA-256：

- arch-blueprint A4：`c8c3272e0a7e967cb86543dfaacb8d0455ace8a9a39d8f16f0054466f7e24dcf`。
- arch-blueprint Letter：`9fa9f8dafe467571a6569b9832c655be819374d4cd498ce81a405e601e763673`。
- inkline-ats A4：`56d26772429c0e7e9800af3ad0070b27b020500452223287c8aad71b743c322f`。

所有原件在本树 ignored `temp/preview-pdf-decoration`，原 JSON 与 `gate-meta.json` 分名，包含 `unit-red.log`、`unit-green.log`、`browser-red-v2`、`browser-green`、`gates.json`、四门禁 log、`pdfs-parsed.json`、服务身份/停止 receipt 和 `artifact-manifest.json`。两项自身装置失败原样保全：首 browser-red config 在 ignored temp 的 CJS/ESM 身份不匹配（native 1），仅添加 ignored package.json 的 type=module 后运行原案例；首 pypdf helper 把原 PDF 及 attachments 副本重复计入三份集合（native 1），仅排除 attachments 副本，事实/页数/尺寸/嵌字断言不变，原脚本另存 `parse-pdfs-first.py`。没有修改原测试断言或预算。PDF 实际人工打印/逐页视觉验收未运行；实际浏览器第一纸截图仅是预览佐证。

源范围只有 `preview-layout.ts`、自有新 unit 和本报告。`export.ts`、PreviewClient、全部模板（含 ArchBlueprint）、分页/密度/稳定等待区、字体二进制/字集/writer、所有旧测试/配置/锁、packages/API 与主线主持报告均零 diff。contracts tree 保持 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。Web 没有单独 test:contract script；全仓及契约主线门禁由 root 完成，此有限候选不冒称完整 245 或性能问题已关闭。

服务仅 normal 3116，无 AI / mock / 真实用户库 / 付费 Provider。起点服务 foreground 40906、修复服务 53074 均经各自 handle 正常 Ctrl-C 结束（服务退出 1 是停止结果，非门禁失败）；停止后实核 3116 listener=0。未操作 3100/4010/3114/4015 或他人树。提交报告后 clean STOP，等待 root 独立负控、组合复审与 main 最终门禁。
