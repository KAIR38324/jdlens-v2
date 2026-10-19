# 安装包组件与第三方许可

本项目源代码按根 [MIT LICENSE](../../LICENSE) 提供。安装包同时包含其他开源组件，项目 MIT 不能代替它们各自的版权/许可。以下说明如何读取**实际打包结果**，不把静态直接依赖表当作制品闭集，也不宣称最终安装包已完成独立许可复核。

## 随包文件

安装位置下的 `resources/runtime/` 包含构建脚本生成的文件：

| 文件 | 格式和用途 |
| --- | --- |
| `components.json` | `format: jdlens-components/v1`；`components` 项含 `name`、`version`、`license`，来自实际资源中的 package manifest。它是本项目组件清单，不冒称完整 SPDX/CycloneDX SBOM 或漏洞扫描结果。 |
| `resources-manifest.json` | `format: jdlens-runtime/v1`，含产品 `version` 和 `files[{path,bytes,sha256}]`；路径相对 runtime，用于核对列出的程序资源。 |
| `THIRD-PARTY-NOTICES.txt` | 聚合实际随包许可原文并标出相对来源路径，包含项目 MIT 以及 Web/API 依赖、嵌套 compiled 模块和字体许可。 |

构建准备目录为 `apps/desktop/resources/runtime/`；unpacked 对应 `apps/desktop/release/win-unpacked/resources/runtime/`。安装程序外层还保留 `LICENSE.electron.txt` 和 `LICENSES.chromium.html`；这两份不位于 runtime 清单内，必须单独随包核对。不要通过某个开发机 node_modules 路径猜最终用户拿到的文件。

主进程内联的更新依赖另在 `resources/updater-components.json` 和 `resources/updater-notices.txt` 随包，不冒充Web/API资源。构建按实际esbuild输入与SDK安装依赖闭集核对，分别标记是否bundled，拒绝未内联的第三方裸import或缺许可；安装依赖并不全部成为运行代码。组件清单引用notices及各许可原文的bytes/SHA256；app-update.yml仅受控本地缓存/发布者策略，不能提供第二份在线更新真值。

有限来源例外：lazy-val1.0.5原npm包仅声明author Vladimir Krivosheev/license MIT，未附单独LICENSE或年份。随包保留原package.json和固定registry/SRI/上游commit来源，并附明确标注的JDLens标准MIT条款补充notice；不伪称上游原LICENSE、不发明版权年份或权利人。组件项标记 `licenseEvidence: package-metadata+supplemental-notice`，本地补充文件及hash可核。这是分发来源记录，不作法律保证；最终发行报告须列此例外。

## 重点资源

- PDF Noto 子集：源资产在 `apps/web/public/fonts/pdf/`，保留 `OFL.txt` 与来源/再生说明 `README.md`；随本地字体一同打包，不能只放项目 MIT。
- PDF.js：保留自身 Apache 2.0 许可，以及 `standard_fonts/LICENSE_FOXIT`、相关标准字体/资源的各自许可；worker、CMaps、wasm 等按实际资源布局携带。
- Next/React 与 Next 内嵌 compiled 模块：canonical 包许可与嵌套许可都要保留，不能因 standalone tracing 没复制根 LICENSE 就视作无需许可。
- 原生 canvas、Windows 架构依赖及 Electron/Chromium：按实际安装包的依赖/资源和自带许可核对，不能用开发工具自身许可替代运行时许可。

## PDF.js 本地修改声明

随包 `pdfjs-dist@5.4.149` 包含 JDLens 修改，仍保留上游版权与 Apache 2.0 许可。根 `pnpm.patchedDependencies` 与锁文件固定补丁源 `apps/desktop/patches/pdfjs-dist-5.4.149.patch`，修改说明位于 `apps/desktop/patches/README.md`。补丁只在 `legacy/build/pdf.mjs` 与 `legacy/build/pdf.worker.mjs` 两处 Node 环境判别中额外允许 Electron `process.type === "utility"`；renderer 与 NW.js 继续排除，两份修改文件均有变更注释。

在安装目录的 `resources/runtime/api/apps/api/node_modules/pdfjs-dist/` 查看 `NOTICE.jdlens` 与原补丁 `JDLENS-ELECTRON-UTILITY.patch`。声明同时进入 runtime 的 `THIRD-PARTY-NOTICES.txt`；`components.json` 的 PDF.js 项标记 `modified: true`，并提供 `patch.path` 与 `patch.sha256`。资源清单核对修改后的模块、补丁与声明，最终哈希以该精确包的实际清单为准。

这是对已落地修改及归因入口的说明；作者的 Electron 解析红绿不代替 R05 的独立接受、最终安装 UI 或完整资源复验。

## 首发核对

对最终包重新生成组件/资源/许可清单，核产品版本、列出的 SHA256 和实际文件，检查完整声明而非只检查许可证文件数量。安装路径移动后应仍能查看这些声明，包内不得带开发目录链接、真实资料、Key、`.env`、测试种子或本地视频。

包级 `desktop:smoke -- --verify-only` 检查原样 ASAR 入口、清单哈希、若干必需许可和 fuses；它不是法律结论、完整安装/UI验收或 Electron 二进制漏洞审计。最终精确制品的独立许可接受由交付报告记录。
