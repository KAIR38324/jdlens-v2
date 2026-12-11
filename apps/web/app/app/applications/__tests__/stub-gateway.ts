/**
 * 投递管理测试共享件：契约合法的实体工厂 + 具备真实网关语义（CAS、单事务
 * createApplicationWithEvent/updateApplicationWithEvent、图级删除全有或全无）
 * 的内存 BusinessGateway stub。
 */
import type {
  Application,
  ApplicationEvent,
  JD,
  ResumeVariant,
  ViewConfig,
} from "@jdlens/contract-client/generated";
import { createApplication, emptyEntityCollection } from "@jdlens/domain";
import type {
  BusinessGateway,
  DeleteEntityGraphInput,
  DeleteEntityGraphResult,
} from "@jdlens/local-data";
import { defaultViewConfigRow } from "../_lib/view-config";

export const TEST_NOW = "2026-09-01T08:00:00.000Z";

export function makeApp(
  overrides: Partial<Parameters<typeof createApplication>[0]> & { company: string; position: string },
): { application: Application; event: ApplicationEvent } {
  return createApplication({ ...overrides }, TEST_NOW);
}

export interface UpdateWithEventCall {
  application: Application;
  baseRevision: number;
  event: ApplicationEvent | null;
}

export function makeGatewayStub(seed: {
  applications?: { application: Application; event: ApplicationEvent }[];
  jds?: JD[];
  variants?: ResumeVariant[];
  viewConfigs?: ViewConfig[];
}) {
  const apps = new Map<string, Application>();
  const events = new Map<string, ApplicationEvent>();
  for (const item of seed.applications ?? []) {
    apps.set(item.application.meta.id, item.application);
    events.set(item.event.meta.id, item.event);
  }
  const configs = new Map<string, ViewConfig>(
    (seed.viewConfigs ?? []).map((row) => [`${row.viewType}:${row.name}`, row]),
  );
  const jds = seed.jds ?? [];
  const variants = seed.variants ?? [];

  const calls = {
    updateWithEvent: [] as UpdateWithEventCall[],
    createWithEvent: [] as { application: Application; event: ApplicationEvent }[],
    graph: [] as DeleteEntityGraphInput[],
  };

  /** 模拟另一写入者改动（下一次 CAS 必然冲突）。 */
  const bumpRevision = (id: string) => {
    const stored = apps.get(id);
    if (stored) apps.set(id, { ...stored, meta: { ...stored.meta, revision: stored.meta.revision + 1 } });
  };

  const gateway = {
    list: async (collection: string) => {
      switch (collection) {
        case "applications":
          return [...apps.values()];
        case "applicationEvents":
          return [...events.values()];
        case "jds":
          return jds;
        case "resumeVariants":
          return variants;
        case "viewConfigs":
          return [...configs.values()];
        default:
          return [];
      }
    },
    get: async (collection: string, id: string) =>
      collection === "applications" ? apps.get(id) : collection === "jds" ? jds.find(item => item.meta.id === id) : collection === "resumeVariants" ? variants.find(item => item.meta.id === id) : events.get(id),
    create: async (collection: string, entity: Application | ApplicationEvent | ViewConfig) => {
      if (collection === "viewConfigs") {
        configs.set(`${(entity as ViewConfig).viewType}:${(entity as ViewConfig).name}`, entity as ViewConfig);
      } else if (collection === "applicationEvents") {
        events.set(entity.meta.id, entity as ApplicationEvent);
      } else {
        apps.set(entity.meta.id, entity as Application);
      }
      return { status: "created" as const, entity };
    },
    update: async (collection: string, entity: ViewConfig, baseRevision: number) => {
      const stored = configs.get(`${entity.viewType}:${entity.name}`);
      if (!stored) return { status: "not-found" as const, entityId: entity.meta.id };
      if (stored.meta.revision !== baseRevision) {
        return {
          status: "conflict" as const,
          conflict: {
            entityType: collection,
            entityId: entity.meta.id,
            expectedRevision: baseRevision,
            actualRevision: stored.meta.revision,
            localUpdatedAt: stored.meta.updatedAt,
            incomingUpdatedAt: entity.meta.updatedAt,
            resolution: "pending" as const,
          },
        };
      }
      const stamped = { ...entity, meta: { ...entity.meta, revision: baseRevision + 1 } };
      configs.set(`${entity.viewType}:${entity.name}`, stamped);
      return { status: "ok" as const, entity: stamped, revision: baseRevision + 1 };
    },
    createApplicationWithEvent: async (application: Application, event: ApplicationEvent) => {
      calls.createWithEvent.push({ application, event });
      if (apps.has(application.meta.id)) return { status: "exists" as const, entityId: application.meta.id };
      apps.set(application.meta.id, application);
      events.set(event.meta.id, event);
      return { status: "created" as const, entityId: application.meta.id };
    },
    updateApplicationWithEvent: async (
      application: Application,
      baseRevision: number,
      event: ApplicationEvent | null,
    ) => {
      calls.updateWithEvent.push({ application, baseRevision, event });
      const stored = apps.get(application.meta.id);
      if (!stored) return { status: "not-found" as const, entityId: application.meta.id };
      if (stored.meta.revision !== baseRevision) {
        return {
          status: "conflict" as const,
          conflict: {
            entityType: "applications",
            entityId: application.meta.id,
            expectedRevision: baseRevision,
            actualRevision: stored.meta.revision,
            localUpdatedAt: stored.meta.updatedAt,
            incomingUpdatedAt: application.meta.updatedAt,
            resolution: "pending" as const,
          },
        };
      }
      const stamped: Application = {
        ...application,
        meta: { ...application.meta, revision: baseRevision + 1, updatedAt: TEST_NOW },
      };
      apps.set(application.meta.id, stamped);
      if (event) events.set(event.meta.id, event);
      return { status: "ok" as const, entity: stamped, revision: baseRevision + 1 };
    },
    deleteEntityGraph: async (input: DeleteEntityGraphInput): Promise<DeleteEntityGraphResult> => {
      calls.graph.push(input);
      const target = apps.get(input.target.entityId);
      const conflict = (entityId: string): DeleteEntityGraphResult => ({
        status: "conflict",
        conflict: {
          entityType: input.target.collection,
          entityId,
          expectedRevision: 0,
          actualRevision: 1,
          localUpdatedAt: "",
          incomingUpdatedAt: "",
          resolution: "pending",
        },
      });
      if (!target || target.meta.revision !== input.target.expectedRevision) {
        return conflict(input.target.entityId);
      }
      for (const spec of input.dependents ?? []) {
        const row = events.get(spec.entityId);
        if (!row || row.meta.revision !== spec.expectedRevision) return conflict(spec.entityId);
      }
      const undo = [
        ...(input.dependents ?? []).map((spec) => ({
          collection: spec.collection,
          entity: events.get(spec.entityId)!,
        })),
        { collection: input.target.collection, entity: target },
      ];
      for (const spec of input.dependents ?? []) events.delete(spec.entityId);
      apps.delete(input.target.entityId);
      return { status: "ok", undo } as unknown as DeleteEntityGraphResult;
    },
    exportEntities: async () => ({
      ...emptyEntityCollection(),
      applications: [...apps.values()],
      applicationEvents: [...events.values()],
      jds,
      resumeVariants: variants,
      viewConfigs: [...configs.values()],
    }),
    search: async () => [],
  };
  return { gateway: gateway as unknown as BusinessGateway, calls, apps, events, configs, bumpRevision };
}

export function makeSharedQueryRow(
  filters: Record<string, string | number | boolean | null>,
  now = TEST_NOW,
): ViewConfig {
  return { ...defaultViewConfigRow("table", "shared-query", now), filters };
}
