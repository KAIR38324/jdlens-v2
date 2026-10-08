import { buildApp } from "../../../api/src/app.js";
import { ContractValidator } from "../../../api/src/contracts.js";
import type { Provider } from "../../../api/src/provider.js";
import { defaultRuntimeConfig } from "../../../api/src/runtime.js";

const validator = new ContractValidator();
const sourceText = "林示例 后端工程师 示例大学 计算机科学 熟悉 TypeScript 待完善项目";
export const syntheticResumeProvider: Provider = {
  async generateJson(request) {
    const userMessage = request.messages.find((message) => message.role === "user")?.content;
    if (typeof userMessage !== "string") throw new Error("API-04 synthetic provider received no user message");
    const envelope = JSON.parse(userMessage) as {
      untrustedInput?: { blocks?: Array<{ blockId: string; text: string }> };
    };
    const block = envelope.untrustedInput?.blocks?.[0];
    if (!block || !block.text.includes(sourceText)) {
      throw new Error("API-04 synthetic provider did not receive the expected parsed DOCX text");
    }
    const text = sourceText;
    const value = {
      draft: {
        basics: {
          fullName: "林示例",
          headline: "后端工程师",
          email: null,
          phone: null,
          location: null,
          summary: "熟悉 TypeScript",
          links: [],
        },
        targetRoles: [],
        work: [],
        projects: [],
        education: [{
          itemId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          title: "示例大学",
          subtitle: "计算机科学",
          bullets: ["计算机科学"],
          details: {},
        }],
        skills: [{
          itemId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          title: "TypeScript",
          subtitle: "熟悉",
          bullets: ["熟悉 TypeScript"],
          keywords: ["TypeScript"],
          details: {},
        }],
        certifications: [],
        awards: [],
        languages: [],
        customSections: [],
      },
      fieldEvidence: [{
        entityType: "resume",
        entityId: "22222222-2222-4222-8222-222222222222",
        itemId: block.blockId,
        fieldPath: "/basics/fullName",
        quote: text,
        range: null,
      }],
      confidence: 0.99,
      warnings: [],
      unclassifiedFragments: [
        {
          fragmentId: "44444444-4444-4444-8444-444444444444",
          text: "待完善项目",
          sourceBlockIds: [block.blockId],
        },
      ],
    };
    validator.assert("ResumeStructureResult", value);
    return { value };
  },
};

const port = Number(process.env.PORT ?? 4011);
const origin = process.env.API_CORS_ORIGINS?.split(",").filter(Boolean) ?? ["http://127.0.0.1:3100"];
if (process.env.PRE_UAT_VALIDATE_ONLY !== "1") {
  const app = buildApp({
    provider: syntheticResumeProvider,
    runtime: { ...defaultRuntimeConfig, port, corsOrigins: origin },
  });

  void app.listen({ port, host: "127.0.0.1" }).catch((error: unknown) => {
    console.error("synthetic Fastify startup failed", error);
    process.exitCode = 1;
  });

  async function shutdown() {
    app.beginShutdown();
    await app.close();
    process.exitCode = 0;
  }
  process.once("SIGTERM", () => { void shutdown(); });
  process.once("SIGINT", () => { void shutdown(); });
}
