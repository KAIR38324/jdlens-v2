import { createRequire } from "node:module";
import { copyFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

// Use the monorepo's pinned esbuild. This developer-only export never enters
// Next's module graph or the desktop runtime.
const { build } = createRequire(new URL("../../desktop/package.json", import.meta.url))("esbuild");
const root = fileURLToPath(new URL("./", import.meta.url));
const output = fileURLToPath(new URL("../../../temp/jdlens-ui/", import.meta.url));
const exporter = fileURLToPath(new URL("../../../temp/jdlens-svg-export.cjs", import.meta.url));
const common = { bundle: true, jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' } };
mkdirSync(output, { recursive: true });
await build({ ...common, entryPoints: [join(root, "export-assets.tsx")], platform: "node", outfile: exporter });
execFileSync(process.execPath, [exporter, output]);
await build({ ...common, entryPoints: [join(root, "gallery.tsx")], outdir: output, minify: true });
copyFileSync(join(root, "index.html"), join(output, "index.html"));
console.log("JDLens UI", output);
