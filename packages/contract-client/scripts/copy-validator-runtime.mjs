import fs from "node:fs";
import path from "node:path";
import { OUT_DIR, PACKAGE_ROOT } from "./generation-sources.mjs";

// tsc consumes the paired declarations; copy their ordinary JS runtime modules.
for (const relative of ["validators", "current/validators", "relaxed-WizardDraft", "relaxed-ImportTask", "markdown/validators", "markdown/relaxed-ResumeImportTask", "resume-history/validators"]) {
  const target = path.join(PACKAGE_ROOT, "dist/generated", relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  for (const extension of [".js", ".d.ts"]) fs.copyFileSync(path.join(OUT_DIR, relative + extension), target + extension);
}
