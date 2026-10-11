/**
 * Contract validation hook: real Ajv validation against the frozen v2 schemas
 * via @jdlens/contract-client, on by default, injectable, and switchable off.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { SCHEMA_TITLES, CURRENT_SCHEMA_TITLES } from "@jdlens/contract-client";
import {
  COLLECTION_SCHEMA_TITLES,
  ENTITY_COLLECTION_KEYS,
} from "@jdlens/domain";
import { BusinessGateway } from "../gateways/business.js";
import { EntityValidationError } from "../validation.js";
import { makeResume, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];

function makeGateway(validator?: undefined | null): BusinessGateway {
  const gateway = new BusinessGateway({
    name: uniqueDbName("biz-validation"),
    ...(validator === null ? { validator: null } : {}),
  });
  gateways.push(gateway);
  return gateway;
}

afterEach(() => {
  while (gateways.length > 0) gateways.pop()?.close();
});

describe("contract validation hook", () => {
  it("has a frozen schema title for every business collection", () => {
    const legacyCollections = ["resumes", "resumeVariants", "jds", "applications", "applicationEvents", "questions", "selfIntroDrafts", "mockInterviewSessions", "activities", "viewConfigs"] as const;
    for (const collection of legacyCollections) {
      expect(SCHEMA_TITLES).toContain(COLLECTION_SCHEMA_TITLES[collection]);
    }
    expect(legacyCollections).toHaveLength(10);
    expect(CURRENT_SCHEMA_TITLES).toContain(COLLECTION_SCHEMA_TITLES.customResumes);
    expect(ENTITY_COLLECTION_KEYS).toEqual([...legacyCollections, "customResumes"]);
    expect(ENTITY_COLLECTION_KEYS).toHaveLength(11);
  });

  it("accepts a schema-valid entity", async () => {
    const gateway = makeGateway();
    const result = await gateway.create("resumes", makeResume());
    expect(result.status).toBe("created");
  });

  it("rejects an entity missing a required field and writes nothing", async () => {
    const gateway = makeGateway();
    const broken = { ...(makeResume() as unknown as Record<string, unknown>) };
    delete broken["name"]; // Resume.schema.json requires "name"

    const attempt = gateway.create("resumes", broken as never);
    await expect(attempt).rejects.toBeInstanceOf(EntityValidationError);
    await expect(attempt).rejects.toThrow(/rejected by contract validation/);
    expect(await gateway.count("resumes")).toBe(0);
  });

  it("surfaces structured issues on the rejection error", async () => {
    const gateway = makeGateway();
    const broken = { ...(makeResume() as unknown as Record<string, unknown>) };
    delete broken["name"];

    const error = await gateway
      .create("resumes", broken as never)
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(EntityValidationError);
    const validationError = error as EntityValidationError;
    expect(validationError.collection).toBe("resumes");
    expect(validationError.issues.length).toBeGreaterThan(0);
    expect(validationError.issues.some((i) => i.keyword === "required")).toBe(true);
  });

  it("supports an injected validator and an explicit off switch", async () => {
    const injected = vi.fn(() => []);
    const withCustom = new BusinessGateway({
      name: uniqueDbName("biz-validation"),
      validator: injected,
    });
    gateways.push(withCustom);
    await withCustom.create("resumes", makeResume());
    expect(injected).toHaveBeenCalledWith("resumes", expect.objectContaining({}));

    const disabled = makeGateway(null);
    const broken = { ...(makeResume() as unknown as Record<string, unknown>) };
    delete broken["name"];
    const result = await disabled.create("resumes", broken as never);
    expect(result.status).toBe("created");
  });

  it("validates on CAS update too", async () => {
    const gateway = makeGateway();
    const created = await gateway.create("resumes", makeResume());
    if (created.status !== "created") throw new Error("create failed");

    const broken = { ...(created.entity as unknown as Record<string, unknown>) };
    delete broken["status"];
    await expect(gateway.update("resumes", broken as never, 1)).rejects.toBeInstanceOf(
      EntityValidationError,
    );
    // The stored entity keeps its last valid state.
    const stored = await gateway.get("resumes", created.entity.meta.id);
    expect(stored?.meta.revision).toBe(1);
  });
});
