/**
 * Entity dependency graph and deletion impact planning.
 *
 * Edges encode the foreign-key relations of the frozen v2 schemas:
 *
 *   Resume        <- ResumeVariant.parentResumeId   (required)
 *   Resume        <- SelfIntroDraft.resumeId        (required)
 *   Resume        <- MockInterviewSession.resumeId  (required)
 *   JD            <- ResumeVariant.targetJdId       (required)
 *   JD            <- Application.jdId               (nullable, snapshot-able)
 *   JD            <- Question.jdId                  (nullable)
 *   JD            <- SelfIntroDraft.jdId            (nullable)
 *   JD            <- MockInterviewSession.jdId      (required)
 *   ResumeVariant <- Application.resumeVariantId    (nullable, snapshot-able)
 *   Application   <- ApplicationEvent.applicationId (required)
 *   Application   <- MockInterviewSession.applicationId (nullable)
 *   MockInterviewSession <- Question.mockInterviewSessionId (nullable)
 *
 * Deletion semantics trace back to the PRD:
 *   F04-AC04  deleting a resume with dependents must offer
 *             cancel | detach | delete-with-children
 *   F07-AC06  deleting a JD must first list related applications,
 *             tailored resumes and interview records
 *   F10-AC07  applications keep a readable snapshot / "deleted" reference
 *             when their linked resume or JD is removed
 */

import type { EntityCollection, EntityCollectionKey } from "./types.js";
import { ENTITY_COLLECTION_KEYS, emptyEntityCollection } from "./types.js";

export interface RelationSpec {
  /** Collection that holds the foreign key (the dependent side). */
  dependent: EntityCollectionKey;
  /** Collection being referenced. */
  referenced: EntityCollectionKey;
  /** FK field name on the dependent entity. */
  field: string;
  /** Whether the FK may be set to null (detach is a valid user choice). */
  nullable: boolean;
  /** Whether the dependent supports a built-in historical snapshot. */
  snapshotSupported: boolean;
}

export const RELATIONS: readonly RelationSpec[] = [
  { dependent: "customResumes", referenced: "resumes", field: "parentResumeId", nullable: false, snapshotSupported: false },
  { dependent: "applications", referenced: "customResumes", field: "customResumeId", nullable: true, snapshotSupported: true },
  { dependent: "resumeVariants", referenced: "resumes", field: "parentResumeId", nullable: false, snapshotSupported: false },
  { dependent: "resumeVariants", referenced: "jds", field: "targetJdId", nullable: false, snapshotSupported: false },
  { dependent: "applications", referenced: "jds", field: "jdId", nullable: true, snapshotSupported: true },
  { dependent: "applications", referenced: "resumeVariants", field: "resumeVariantId", nullable: true, snapshotSupported: true },
  { dependent: "applicationEvents", referenced: "applications", field: "applicationId", nullable: false, snapshotSupported: false },
  { dependent: "questions", referenced: "jds", field: "jdId", nullable: true, snapshotSupported: false },
  { dependent: "questions", referenced: "mockInterviewSessions", field: "mockInterviewSessionId", nullable: true, snapshotSupported: false },
  { dependent: "selfIntroDrafts", referenced: "resumes", field: "resumeId", nullable: false, snapshotSupported: false },
  { dependent: "selfIntroDrafts", referenced: "jds", field: "jdId", nullable: true, snapshotSupported: false },
  { dependent: "mockInterviewSessions", referenced: "resumes", field: "resumeId", nullable: false, snapshotSupported: false },
  { dependent: "mockInterviewSessions", referenced: "jds", field: "jdId", nullable: false, snapshotSupported: false },
  { dependent: "mockInterviewSessions", referenced: "applications", field: "applicationId", nullable: true, snapshotSupported: false },
];

export interface DependencyEdge {
  dependentType: EntityCollectionKey;
  dependentId: string;
  referencedType: EntityCollectionKey;
  referencedId: string;
  /** FK field on the dependent entity. */
  field: string;
  nullable: boolean;
  snapshotSupported: boolean;
  /** True when the referenced entity is absent from the collection. */
  dangling: boolean;
}

export interface DependencyGraph {
  edges: DependencyEdge[];
  /** Number of entities that were indexed, per collection. */
  entityCounts: Record<EntityCollectionKey, number>;
}

function nodeKey(type: EntityCollectionKey, id: string): string {
  return `${type}:${id}`;
}

/** Build the dependency graph for a full (or partial) entity collection. */
export function buildDependencyGraph(entities: Partial<EntityCollection>): DependencyGraph {
  const full = { ...emptyEntityCollection(), ...entities };
  const idIndex = new Map<string, true>();
  for (const key of ENTITY_COLLECTION_KEYS) {
    for (const entity of full[key]) {
      idIndex.set(nodeKey(key, entity.meta.id), true);
    }
  }

  const edges: DependencyEdge[] = [];
  for (const rel of RELATIONS) {
    for (const entity of full[rel.dependent]) {
      const raw = (entity as unknown as Record<string, unknown>)[rel.field];
      if (typeof raw !== "string" || raw.length === 0) continue;
      edges.push({
        dependentType: rel.dependent,
        dependentId: entity.meta.id,
        referencedType: rel.referenced,
        referencedId: raw,
        field: rel.field,
        nullable: rel.nullable,
        snapshotSupported: rel.snapshotSupported,
        dangling: !idIndex.has(nodeKey(rel.referenced, raw)),
      });
    }
  }

  const entityCounts = {} as Record<EntityCollectionKey, number>;
  for (const key of ENTITY_COLLECTION_KEYS) entityCounts[key] = full[key].length;
  return { edges, entityCounts };
}

/** Human-readable issues for every dangling reference in the collection. */
export function findDanglingReferences(entities: Partial<EntityCollection>): string[] {
  const graph = buildDependencyGraph(entities);
  return graph.edges
    .filter((edge) => edge.dangling)
    .map(
      (edge) =>
        `${edge.dependentType}/${edge.dependentId} references missing ` +
        `${edge.referencedType}/${edge.referencedId} via "${edge.field}"`,
    );
}

export type DeletionOption = "cancel" | "detach" | "snapshot" | "delete-with-children";

export interface DependentImpact {
  entityType: EntityCollectionKey;
  entityId: string;
  /** FK field through which this dependent references the target (direct deps). */
  via: string | null;
  /** Detach (null the FK) is possible without violating the schema. */
  detachable: boolean;
  /** The dependent can retain a historical snapshot of the deleted entity. */
  snapshotSupported: boolean;
  /** 1 = direct dependent, >1 = reached transitively through other dependents. */
  depth: number;
}

export interface DeletionPlan {
  target: { entityType: EntityCollectionKey; entityId: string };
  /** Direct dependents (depth 1), in deterministic order. */
  dependents: DependentImpact[];
  /** Transitive dependents (depth > 1), e.g. events of a dependent application. */
  transitiveDependents: DependentImpact[];
  /** Whether the user must pick an option before deletion can proceed. */
  requiresChoice: boolean;
  /**
   * Valid user choices. "cancel" is always present. "detach" appears only when
   * at least one direct dependent can drop its reference; "snapshot" only when
   * at least one direct dependent supports snapshots; "delete-with-children"
   * whenever any dependent exists.
   */
  options: DeletionOption[];
}

/** Compute the impact report for deleting one entity. */
export function planDeletion(
  entityType: EntityCollectionKey,
  id: string,
  graph: DependencyGraph,
): DeletionPlan {
  const direct: DependentImpact[] = [];
  const transitive: DependentImpact[] = [];

  let frontier = [nodeKey(entityType, id)];
  const visited = new Set<string>(frontier);
  let depth = 1;
  while (frontier.length > 0) {
    const next: string[] = [];
    for (const edge of graph.edges) {
      if (edge.dangling) continue;
      const refKey = nodeKey(edge.referencedType, edge.referencedId);
      if (!frontier.includes(refKey)) continue;
      const depKey = nodeKey(edge.dependentType, edge.dependentId);
      if (visited.has(depKey)) continue;
      visited.add(depKey);
      next.push(depKey);
      const impact: DependentImpact = {
        entityType: edge.dependentType,
        entityId: edge.dependentId,
        via: depth === 1 ? edge.field : null,
        detachable: edge.nullable,
        snapshotSupported: edge.snapshotSupported,
        depth,
      };
      if (depth === 1) direct.push(impact);
      else transitive.push(impact);
    }
    frontier = next;
    depth += 1;
  }

  const options: DeletionOption[] = ["cancel"];
  if (direct.length > 0) options.push("delete-with-children");
  if (direct.some((d) => d.detachable)) options.push("detach");
  if (direct.some((d) => d.snapshotSupported)) options.push("snapshot");

  return {
    target: { entityType, entityId: id },
    dependents: direct,
    transitiveDependents: transitive,
    requiresChoice: direct.length > 0,
    options,
  };
}
