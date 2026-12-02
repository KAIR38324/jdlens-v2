# 内嵌 PDF 字体资产（F05 浏览器端导出）

浏览器端 PDF 导出使用的中文字体子集。**全部为本地资产，导出路径零网络请求
外部字体服务**（禁止远程跟踪字体）。

## 内容

- `NotoSansSC-Regular.subset.ttf.z` / `NotoSansSC-Bold.subset.ttf.z`：
  Noto Sans CJK SC 子集（TrueType 轮廓），zlib 压缩。写入 PDF 时直接作为
  `/FontFile2` 流（`/Filter /FlateDecode`，zlib 即 Flate），浏览器端无需解压。
- `metrics.json`：每字重的 unitsPerEm、ascent/descent、bbox，以及
  `{码点: [gid, advanceWidth]}` 表。PDF writer 用它排版测量并生成
  `/CIDToGIDMap` 与 `/W`（CID = Unicode 码点，Identity-H 编码）。
- `OFL.txt`：SIL Open Font License 1.1（Noto 字体的再分发许可证）。
- `NotoSerifSC-SemiBold.subset.ttf.z`、`serif-metrics.json` 和 `OFL-NotoSerifSC.txt`：作品集式简历标题的思源宋体子集、对应度量与许可证。预览与 PDF 导出使用同一字体文件。

## 子集范围

GB2312 全字符集（含符号区）+ ASCII + Latin-1 补充 + 通用标点
U+2000–206F + CJK 符号 U+3000–303F + 全角/半角形式 U+FF00–FF65，
共 7693 字形/字重。简历正文超出子集范围的字符由导出预检如实列出，
绝不静默渲染为 .notdef。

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
