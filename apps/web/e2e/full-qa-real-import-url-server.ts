import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import type { FileParseResult, ResumeStructureRequest, ResumeStructureResult } from "@jdlens/contract-client/generated";
import { buildApp } from "../../api/src/app.js";
import { ContractValidator } from "../../api/src/contracts.js";
import { ApiError } from "../../api/src/errors.js";
import type { Provider } from "../../api/src/provider.js";
import { defaultRuntimeConfig } from "../../api/src/runtime.js";
import { SafeWebFetcher } from "../../api/src/web-fetcher.js";

const apiRequire = createRequire(resolve(import.meta.dirname, "../../api/package.json"));
const { PDFDocument, StandardFonts } = apiRequire("pdf-lib") as typeof import("../../api/node_modules/pdf-lib/cjs/index.js");
export const pdfText = "Alex Example Backend Engineer Example University Computer Science TypeScript Additional project notes";
export const jdTitle = "Synthetic URL Engineer";
export const jdText = `${jdTitle}\nSynthetic employer\nBuild reliable services\nTypeScript and API design\nExplain performance validation`;
const validator = new ContractValidator();

/** A genuine PDF with a text page; active variant differs only by PDF JavaScript. */
export async function syntheticPdf(active = false): Promise<Buffer> {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  document.addPage([900, 600]).drawText(pdfText, { x: 30, y: 520, size: 12, font });
  if (active) document.addJavaScript("synthetic-active-content", "app.alert('synthetic-test-only')");
  return Buffer.from(await document.save());
}

export function structureFromBlocks(blocks: FileParseResult["blocks"]): ResumeStructureResult {
  const source = blocks.find((block) => block.text.includes(pdfText));
  if (!source) throw new Error("Dynamic API-04 Provider must receive the actual PDF source block");
  const ref = (fieldPath: string, quote: string) => ({ entityType: "resume" as const, entityId: randomUUID(), itemId: source.blockId, fieldPath, quote, range: null });
  const value: ResumeStructureResult = {
    draft: {
      basics: { fullName: "Alex Example", headline: "Backend Engineer", email: null, phone: null, location: null, summary: "TypeScript", links: [] },
      targetRoles: [], work: [], projects: [],
      education: [{ itemId: randomUUID(), title: "Example University", subtitle: "Computer Science", bullets: ["Computer Science"], details: {} }],
      skills: [{ itemId: randomUUID(), title: "TypeScript", bullets: ["TypeScript"], keywords: ["TypeScript"], details: {} }],
      certifications: [], awards: [], languages: [], customSections: [],
    },
    fieldEvidence: [ref("/basics/fullName", "Alex Example"), ref("/education/0/title", "Example University"), ref("/skills/0/title", "TypeScript")],
    confidence: 1, warnings: [],
    unclassifiedFragments: [{ fragmentId: randomUUID(), text: "Additional project notes", sourceBlockIds: [source.blockId] }],
  };
  validator.assert("ResumeStructureResult", value);
  return value;
}

const provider: Provider = {
  async generateJson(request) {
    const data = request.messages.find((message) => message.role === "user")?.content;
    if (typeof data !== "string") throw new Error("Missing dynamic structure request");
    const envelope = JSON.parse(data) as { untrustedInput: ResumeStructureRequest["input"]; outputContract?: string };
    if (envelope.outputContract?.endsWith("/ResumeFieldAssistResult.schema.json")) throw new ApiError("PROVIDER_UNAVAILABLE");
    return { value: structureFromBlocks(envelope.untrustedInput.blocks) };
  },
};

/** Real HTTP source and Fastify routes; only Provider and dev-loopback policy are test seams. */
export async function startImportUrlApi() {
  const requestedPaths: string[] = [];
  const site = createServer((request, response) => {
    requestedPaths.push(request.url ?? "");
    if (request.url === "/redirect-private") {
      response.writeHead(302, { location: "http://172.16.23.45/never-requested" }); response.end(); return;
    }
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(`<html><head><title>${jdTitle}</title></head><body><main>${jdText.split("\n").map((line, index) => index === 0 ? `<h1>${line}</h1>` : `<p>${line}</p>`).join("")}</main><script>syntheticHiddenTracking()</script></body></html>`);
  });
  await new Promise<void>((done, reject) => { site.once("error", reject); site.listen(0, "127.0.0.1", done); });
  const address = site.address();
  if (!address || typeof address === "string") throw new Error("Source HTTP server has no port");
  const app = buildApp({ provider, webFetcher: new SafeWebFetcher({ allowDevelopmentLoopbackHttp: true }),
    runtime: { ...defaultRuntimeConfig, port: 0, corsOrigins: ["http://127.0.0.1:3100"] } });
  try { await app.listen({ port: 0, host: "127.0.0.1" }); }
  catch (error) { await new Promise<void>((done) => site.close(() => done())); throw error; }
  const apiAddress = app.server.address();
  if (!apiAddress || typeof apiAddress === "string") throw new Error("Fastify has no port");
  return { apiBase: `http://127.0.0.1:${apiAddress.port}`, siteBase: `http://127.0.0.1:${address.port}`, requestedPaths,
    close: async () => { app.beginShutdown(); await app.close(); await new Promise<void>((done, reject) => site.close((error) => error ? reject(error) : done())); } };
}

if (process.env.FULL_QA_IMPORT_URL_SERVER === "1") {
  void startImportUrlApi().then((server) => {
    console.log(JSON.stringify({ fullQaImportUrl: { apiBase: server.apiBase, siteBase: server.siteBase } }));
    const stop = () => { void server.close().then(() => { process.exitCode = 0; }); };
    process.once("SIGTERM", stop); process.once("SIGINT", stop);
  }).catch((error: unknown) => { console.error(error); process.exitCode = 1; });
}
