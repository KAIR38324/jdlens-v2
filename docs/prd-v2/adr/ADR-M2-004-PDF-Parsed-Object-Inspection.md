# ADR-M2-004：PDF 安全边界使用解析后的对象模型

- 状态：accepted
- 日期：2026-08-27
- 适用范围：API-03 PDF 导入

## 决策

废弃任何对完整 PDF 字节转为 latin1 后进行 lexer、正则或 `endstream` 猜测的安全裁决。PDF.js 继续只作无渲染文本提取；`pdf-lib` `1.17.1` 以严格选项 `ignoreEncryption: false`、`throwOnInvalidObject: true`、`updateMetadata: false`、`capNumbers: true` 装载 xref-aware PDF 对象图。安全检查枚举 `PDFDocument.context.enumerateIndirectObjects()` 的解析结果，递归 `PDFDict`、`PDFArray`、`PDFName`、`PDFRef` 和 `PDFStream`，并使用 visited set 防循环。

PDF.js 成功而对象模型解析失败时 fail closed，绝不导入文本。对象模型语义拒绝危险 action dictionary 的 `/S`（JavaScript、Launch、SubmitForm、ImportData、GoToE、Rendition、Sound、Movie）、`/Type /EmbeddedFile`、Catalog `/OpenAction`、`/AA`、annotation `/A`、Names tree `/EmbeddedFiles` 和 `/JavaScript`。不会执行、保存、跟随 action、URI、附件或 embedded payload；literal string、hex string、comment 和普通 stream 内容不作为 Name。

## 依据与代价

反例 `stream-desync-before-objstm` 在未引用 `/Length 1` stream 中放入未闭合 `(`，而 Catalog 与 `/Launch` 位于随后 Flate ObjStm，xref stream 正确。整文件 lexer 会把前置 stream payload 当语言语法而失步；两个真实解析器都不应这样处理。新测试还覆盖 `%`、`obj`、`/Type /ObjStm`、带 delimiter 的 Flate 二进制、最后一个 ObjStm 含恶意对象、良性二进制流/ObjStm、literal/comment 危险文字及原 13 类 xref-stream cases。

`pdf-lib` 在解析 xref/object stream 时已将压缩对象放入 context；其公共枚举接口不公开物理 ObjStm 的源位置，因此审计证据记录被枚举的压缩 Catalog `1 0 R` 和 Launch action `6 0 R`，而不再伪造基于原始字节的「compressed count」。维持 10 MiB 上传边界、100,000 枚举对象、200 字典递归深度、200 页、10,000 文本块和 request AbortSignal；对象解析位于 PDF.js 前，解析不一致或预算异常均拒绝。

## 依赖安全

新增生产依赖 `pdf-lib@1.17.1` 后，以 OSV querybatch 扫描 API 完整 100 个生产包。首次发现既有 `undici@6.21.1` 的 14 条公告，升级直接依赖至 `undici@6.28.0` 后复扫为 0 findings。
