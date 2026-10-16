# PDF.js Electron utility process adaptation

The integration owner approved this bounded D2 adjustment on 2026-10-16. The original design assumed that PDF.js would use its Node factories inside Electron `utilityProcess`. In pinned `pdfjs-dist@5.4.149`, `legacy/build/pdf.mjs:6051` and `legacy/build/pdf.worker.mjs:5785` instead exclude every Electron process whose type is not `browser`. A utility therefore skips the Node canvas globals and local resource factories.

The same frozen synthetic PDF returned HTTP 200 through plain Node and HTTP 422 `PARSE_FILE_CORRUPT` through the actual Electron gateway utility. An isolated resource copy with only the two environment predicates changed returned 200 with nonempty text through the same renderer/gateway route. This is an author diagnostic result, separate from independent acceptance and the final fused installer.

`pdfjs-dist-5.4.149.patch` adds `process.type === "utility"` to the existing Node-compatible cases. Electron renderers and NW.js remain excluded. It changes no parsing options, active-content checks, network policy, worker execution model, or global process identity. Both modified files carry a change notice, and retain their upstream copyright and Apache-2.0 license.

The root `pnpm.patchedDependencies` entry and lockfile pin this exact patch. Its SHA256 is `bfb0ed14ab1966daf82949ecd06e4ae6f062bcf13a42109db99d06a84686a4ce`. A changed upstream predicate must fail patch application or the focused environment test; do not silently broaden the patch to another version.

Staging copies the patch to `api/apps/api/node_modules/pdfjs-dist/JDLENS-ELECTRON-UTILITY.patch` and writes `NOTICE.jdlens` beside it. The notice enters `THIRD-PARTY-NOTICES.txt`; the PDF.js entry in `components.json` has `modified: true` and the patch's relative path and SHA256. The normal resource manifest hashes the modified modules, patch, and notice.
