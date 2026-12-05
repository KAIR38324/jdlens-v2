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

`han-extension-v2-*` 覆盖 11,171 个码点，在原字表基础上增加 3,478 个汉字，其中 196 个位于 Unicode 补充平面。范围来自 Big5 第一级常用字和 Unihan 17.0 的 `kTGH` 2013 字表。预览只在文稿使用补充字符时注册这些字体，并按补充 Unicode 范围选择字形。矢量 PDF 根据实际使用的字重和宋体字体载入相应资产。 [Big5 码位说明](https://www.ccli.gov.hk/doc/e_hkscs_2001.pdf#page=9) · [Unihan 属性定义](https://www.unicode.org/reports/tr38/tr38-38.html)

常规和粗体使用 Noto Sans CJK SC 2.004，宋体沿用下文的 Noto Serif SC 源文件。生成的是本地静态 TrueType 字体，采用默认横排字形和各自的 SIL OFL 许可证。字体文件、度量和覆盖范围通过同一生成命令产生。资产名含版本，供浏览器缓存。 [Noto Sans CJK 2.004](https://github.com/notofonts/noto-cjk/releases/tag/Sans2.004) · [Unihan 17.0 数据](https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip)

```bash
python3 apps/web/scripts/build-pdf-fonts.py --han-extension \
  NotoSansCJKsc-Regular.otf NotoSansCJKsc-Bold.otf \
  'NotoSerifSC[wght].ttf' Unihan-17.0.0.zip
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
