import { afterEach, describe, expect, it } from "vitest";
import { BusinessGateway } from "../gateways/business.js";
import { SecretsGateway } from "../gateways/secrets.js";
import { exportBackupZip } from "../backup.js";
import { makeResume, uniqueDbName } from "./helpers.js";

const businesses: BusinessGateway[] = [];
const secrets: SecretsGateway[] = [];

afterEach(() => {
  while (businesses.length > 0) businesses.pop()?.close();
  while (secrets.length > 0) secrets.pop()?.close();
});

describe("T25 backup privacy sentinel", () => {
  it("exports business data while excluding a key stored in the separate secrets database", async () => {
    const apiKeySentinel = "SYNTH_KEY_T25_4e7b9c2a";
    const resumeSentinel = "SYNTH_RESUME_T25_1a8d5f3c";
    const business = new BusinessGateway({ name: uniqueDbName("pre-uat-privacy-business") });
    const secretStore = new SecretsGateway({ name: uniqueDbName("pre-uat-privacy-secrets") });
    businesses.push(business);
    secrets.push(secretStore);

    const resume = makeResume({
      content: {
        basics: { fullName: "合成用户", summary: resumeSentinel },
        work: [], projects: [], education: [], skills: [],
      },
    });
    await business.create("resumes", resume);
    const masked = await secretStore.putProviderConfig({
      id: "synthetic-provider-config",
      providerId: "custom",
      displayName: "Synthetic provider",
      baseUrl: "https://provider.example.test/v1",
      model: "synthetic-model",
      apiKey: apiKeySentinel,
      isDefault: true,
    });
    expect(masked).not.toHaveProperty("apiKey");
    expect(await secretStore.getApiKey("synthetic-provider-config")).toBe(apiKeySentinel);

    const { bytes, manifest } = await exportBackupZip(business, {
      appVersion: "2.0.0-pre-uat",
      now: "2026-10-08T00:00:00.000Z",
    });
    const archiveText = new TextDecoder().decode(bytes);
    const resumeText = JSON.stringify(manifest.entities.resumes);

    expect(manifest.exclusions).toContain("apiKeys");
    expect(resumeText).toContain(resumeSentinel);
    expect(archiveText).not.toContain(apiKeySentinel);
    expect(JSON.stringify(manifest)).not.toContain(apiKeySentinel);
  });
});
