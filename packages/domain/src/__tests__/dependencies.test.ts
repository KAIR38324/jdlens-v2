/**
 * Behavior tests for the entity dependency graph and deletion planning.
 */
import { describe, expect, it } from "vitest";
import {
  buildDependencyGraph,
  findDanglingReferences,
  planDeletion,
} from "../dependencies.js";
import type { Application, JD, Resume, ResumeVariant } from "../types.js";
import { emptyEntityCollection } from "../types.js";

function meta(id: string) {
  return {
    id,
    schemaVersion: "2.0.0",
    revision: 1,
    createdAt: "2026-08-14T08:00:00Z",
    updatedAt: "2026-08-14T08:00:00Z",
    archivedAt: null,
  };
}

const RESUME: Resume = { meta: meta("r1"), name: "母版" };
const JD_ENTITY: JD = { meta: meta("j1"), title: "工程师", company: "公司" };
const VARIANT: ResumeVariant = {
  meta: meta("v1"),
  parentResumeId: "r1",
  targetJdId: "j1",
};
const APPLICATION: Application = {
  meta: meta("a1"),
  company: "公司",
  position: "工程师",
  jdId: "j1",
  resumeVariantId: "v1",
};

const ALL = {
  ...emptyEntityCollection(),
  resumes: [RESUME],
  resumeVariants: [VARIANT],
  jds: [JD_ENTITY],
  applications: [APPLICATION],
};

describe("buildDependencyGraph", () => {
  it("indexes entities and marks no dangling edges in a consistent collection", () => {
    const graph = buildDependencyGraph(ALL);
    expect(graph.entityCounts.resumes).toBe(1);
    expect(graph.edges).toHaveLength(4);
    expect(graph.edges.every((e) => !e.dangling)).toBe(true);
  });

  it("marks references to missing entities as dangling", () => {
    const graph = buildDependencyGraph({
      ...emptyEntityCollection(),
      applications: [APPLICATION],
    });
    expect(graph.edges.filter((e) => e.dangling)).toHaveLength(2);
    expect(findDanglingReferences({ applications: [APPLICATION] })).toHaveLength(2);
  });

  it("ignores null foreign keys", () => {
    const orphan: Application = { ...APPLICATION, jdId: null, resumeVariantId: null };
    const graph = buildDependencyGraph({ applications: [orphan] });
    expect(graph.edges).toHaveLength(0);
  });
});

describe("planDeletion", () => {
  const graph = buildDependencyGraph(ALL);

  it("offers cancel/detach/snapshot/delete-with-children when deleting a referenced JD", () => {
    const plan = planDeletion("jds", "j1", graph);
    expect(plan.requiresChoice).toBe(true);
    // Direct dependents: the variant (targetJdId) and the application (jdId).
    expect(plan.dependents.map((d) => d.entityType).sort()).toEqual([
      "applications",
      "resumeVariants",
    ]);
    expect(plan.options).toContain("cancel");
    expect(plan.options).toContain("delete-with-children");
    // applications.jdId is nullable and snapshot-supported.
    expect(plan.options).toContain("detach");
    expect(plan.options).toContain("snapshot");
    const app = plan.dependents.find((d) => d.entityType === "applications");
    expect(app?.detachable).toBe(true);
    expect(app?.snapshotSupported).toBe(true);
    const variant = plan.dependents.find((d) => d.entityType === "resumeVariants");
    expect(variant?.detachable).toBe(false);
  });

  it("reaches transitive dependents (application -> variant) when deleting a resume", () => {
    const plan = planDeletion("resumes", "r1", graph);
    expect(plan.dependents.map((d) => d.entityId)).toEqual(["v1"]);
    expect(plan.transitiveDependents.map((d) => d.entityId)).toEqual(["a1"]);
    expect(plan.transitiveDependents[0]?.depth).toBe(2);
  });

  it("requires no choice for an unreferenced entity", () => {
    const plan = planDeletion("activities", "nobody", graph);
    expect(plan.requiresChoice).toBe(false);
    expect(plan.options).toEqual(["cancel"]);
  });
});
