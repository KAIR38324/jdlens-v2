import { buildApp } from "../../../../apps/api/src/app.js";
import { defaultRuntimeConfig } from "../../../../apps/api/src/runtime.js";

const dimensions = ["relevance", "structure", "factualCredibility", "evidenceSufficiency", "jobFit", "clarity"];

const app = buildApp({
  runtime: { ...defaultRuntimeConfig, corsOrigins: ["http://127.0.0.1:3100"] },
  provider: {
    generateJson: async (request) => {
      const input = JSON.parse(request.messages[1]!.content).untrustedInput as {
        partial: boolean;
        turns: { turnId: string }[];
      };
      const score = (dimension: string) => ({
        dimension,
        score: 100,
        insufficientInformation: false,
        evidenceRefs: [],
        action: "保持当前表现",
      });
      return {
        value: {
          partial: input.partial,
          insufficientInformation: false,
          overallScores: dimensions.map(score),
          perTurn: [{
            turnId: input.turns[0]!.turnId,
            scores: dimensions.map(score),
            quotedAnswerExcerpt: "曾独立主导千人级交易系统上线并降低故障率 99%（合成虚构陈述）",
            actions: ["根据回答补充可核验的项目细节"],
          }],
          strengths: ["曾独立主导千人级交易系统上线并降低故障率 99%（合成虚构陈述）"],
          risks: [],
          actions: ["根据回答补充可核验的项目细节"],
          recommendedQuestions: [],
          hiringProbabilityIncluded: false,
        },
      };
    },
  },
});

const origin = await app.listen({ port: 0, host: "127.0.0.1" });
process.stdout.write(`${JSON.stringify({ ready: true, origin })}\n`);

const close = async () => {
  await app.close();
};
process.once("SIGTERM", () => void close());
process.once("SIGINT", () => void close());
