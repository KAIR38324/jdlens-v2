import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

test("API13 container build has frozen type dependency manifest and source before their consumers", () => {
  const docker = readFileSync(resolve(import.meta.dirname, "../Dockerfile"), "utf8");
  const manifest = "COPY packages/contract-client/package.json packages/contract-client/package.json";
  const source = "COPY packages/contract-client packages/contract-client";
  assert.ok(docker.indexOf(manifest) >= 0 && docker.indexOf(manifest) < docker.indexOf("RUN pnpm install --frozen-lockfile --filter @jdlens/api..."));
  assert.ok(docker.indexOf(source) >= 0 && docker.indexOf(source) < docker.indexOf("RUN pnpm --filter @jdlens/api run build"));
  assert.match(docker, /pnpm --filter @jdlens\/api deploy --legacy --prod \/out/u);
  assert.match(docker, /USER 10001:10001/u); assert.match(docker, /CMD \["node", "apps\/api\/dist\/server\.js"\]/u);
});
