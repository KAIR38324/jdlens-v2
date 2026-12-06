# 内嵌 PDF 字体资产（F05 浏览器端导出）

浏览器端 PDF 导出使用的中文字体子集。**全部为本地资产，导出路径零网络请求
外部字体服务**（禁止远程跟踪字体）。

## 内容

- `NotoSansSC-Regular.subset.ttf.z` / `NotoSansSC-Bold.subset.ttf.z`：
  Noto Sans CJK SC 子集（TrueType 轮廓），zlib 压缩。写入 PDF 时直接作为
  `/FontFile2` 流（`/Filter /FlateDecode`，zlib 即 Flate），浏览器端无需解压。
- `metrics.json`：每字重的 unitsPerEm、ascent/descent、bbox，以及
  `{码点: [gid, advanceWidth]}` 表。PDF writer 用它排版测量并生成
  `/CIDToGIDMap` 与 `/W`。Identity-H 使用 16 位 CID，基本平面沿用码点作为 CID，补充平面字在文档内分配 CID。`ToUnicode` 映射用 UTF-16BE 保存原字，供选取、复制和搜索。 [PDF 1.7 §9.10.3](https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf#page=302)
- `OFL.txt`：SIL Open Font License 1.1（Noto 字体的再分发许可证）。
- `NotoSerifSC-SemiBold.subset.ttf.z`、`serif-metrics.json` 和 `OFL-NotoSerifSC.txt`：作品集式简历标题的思源宋体子集、对应度量与许可证。预览与 PDF 导出使用同一字体文件。

## 子集范围

GB2312 全字符集（含符号区）+ ASCII + Latin-1 补充 + 通用标点
U+2000–206F + CJK 符号 U+3000–303F + 全角/半角形式 U+FF00–FF65，
共 7693 字形/字重。简历正文超出子集范围的字符由导出预检如实列出，
绝不静默渲染为 .notdef。

### 汉字补充字体

`han-extension-v3-*` 覆盖 13,226 个码点，在原字表基础上增加 5,533 个汉字，其中 2,251 个位于 Unicode 补充平面。保留 Big5 第一级常用字和 Unihan 17.0 的 `kTGH` 2013 字表，并加入三种源字体共同覆盖的补充平面 CJK 统一汉字，包括姓名用字「𠮷」。预览只在文稿使用补充字符时注册这些字形。矢量 PDF 按实际使用的字重加载本地资产。 [Big5 码位说明](https://www.ccli.gov.hk/doc/e_hkscs_2001.pdf#page=9) · [Unihan 属性定义](https://www.unicode.org/reports/tr38/tr38-38.html)

补充黑体使用 Noto Sans CJK SC 2.004 的 Regular 和 Bold，补充宋体使用 Noto Serif CJK SC 2.003 的 SemiBold 静态 OTF。补充宋体的许可证为 `OFL-NotoSerifCJK.txt`。生成会同步写入重命名后的静态 TrueType、字形度量和覆盖范围。既有基本字形使用原有资产，补充字体由版本化路径缓存。 [Noto Sans CJK 2.004](https://github.com/notofonts/noto-cjk/releases/tag/Sans2.004) · [Noto Serif CJK 2.003](https://github.com/notofonts/noto-cjk/releases/tag/Serif2.003) · [Unihan 17.0 数据](https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip)

```bash
python3 apps/web/scripts/build-pdf-fonts.py --han-extension \
  NotoSansCJKsc-Regular.otf NotoSansCJKsc-Bold.otf \
  NotoSerifCJKsc-SemiBold.otf Unihan-17.0.0.zip
```

## 来源与再生成

来源：系统 Noto Sans CJK SC（Debian `fonts-noto-cjk`，上游
https://github.com/googlefonts/noto-cjk，SIL OFL 1.1）。CFF 轮廓经
cu2qu 转为 TrueType。再生成：

```bash
python3 apps/web/scripts/build-pdf-fonts.py
```

宋体来自 Google Fonts 的 `ofl/notoserifsc/NotoSerifSC[wght].ttf`，源文件 SHA‑256 为 `050080d9255a86808f2945bffac582b31ef32bc36411ce29563b4961670c66f9`。生成时取 600 字重，采用与现有黑体相同的 7693 个码点。 [Google Fonts 源文件与许可证](https://github.com/google/fonts/tree/main/ofl/notoserifsc)

```bash
python3 apps/web/scripts/build-pdf-fonts.py --serif-source 'NotoSerifSC[wght].ttf' --serif-license OFL.txt
```
