/**
 * F10 视图配置序列化 round trip + 查询性能门槛：
 * filterApplications + sortApplications 在 1000 条合成记录上须远低于 50ms
 * （CI 放宽断言到 200ms，并打印实测值）。
 */
import { describe, expect, it } from "vitest";
import {
  EMPTY_APPLICATION_QUERY,
  filterApplications,
  serializeCustomFieldDefs,
  sortApplications,
  type ApplicationQuery,
  type CustomFieldDef,
} from "@jdlens/domain";
import type { Application } from "@jdlens/contract-client/generated";
import { parseSharedQuery, serializeSharedQuery } from "../_lib/view-config";
import { makeApp, TEST_NOW } from "./stub-gateway";

describe("shared-query 序列化 round trip", () => {
  it("查询 + 字段定义完整往返", () => {
    const defs: CustomFieldDef[] = [
      { key: "round", label: "面试轮次", type: "select", options: ["一面", "二面"] },
      { key: "referral", label: "是否内推", type: "checkbox", options: [] },
    ];
    const query: ApplicationQuery = {
      ...EMPTY_APPLICATION_QUERY,
      search: "前端",
      statuses: ["applied", "interview"],
      sources: ["BOSS"],
      companies: ["甲公司"],
      tags: ["急招"],
      priorities: ["high"],
      dateField: "appliedAt",
      dateFrom: "2026-08-01",
      dateTo: null,
      customFieldFilters: [{ key: "round", op: "eq", value: "一面" }],
      includeArchived: true,
    };
    const parsed = parseSharedQuery(serializeSharedQuery(query, defs));
    expect(parsed.query).toEqual(query);
    expect(parsed.defs).toEqual(defs);
  });

  it("损坏条目逐项回退，不拖垮整份配置", () => {
    const parsed = parseSharedQuery({
      "q.search": "ok",
      "q.statuses": "{broken json",
      "q.includeArchived": 1 as unknown as boolean,
      "cf.bad": "not-json",
      ...serializeCustomFieldDefs([{ key: "good", label: "好字段", type: "text", options: [] }]),
    });
    expect(parsed.query.search).toBe("ok");
    expect(parsed.query.statuses).toEqual([]);
    expect(parsed.query.includeArchived).toBe(false);
    expect(parsed.defs).toEqual([{ key: "good", label: "好字段", type: "text", options: [] }]);
  });
});

describe("查询性能（1000 条）", () => {
  it("filter + sort 远低于 50ms", () => {
    const apps: Application[] = [];
    for (let index = 0; index < 1000; index += 1) {
      const { application } = makeApp({
        company: `公司${index % 37}`,
        position: `职位${index}`,
        status: (["saved", "applied", "interview", "offer"] as const)[index % 4],
        source: index % 2 === 0 ? "BOSS" : "内推",
        tags: index % 3 === 0 ? ["急招"] : [],
      });
      apps.push(application);
    }
    const query: ApplicationQuery = {
      ...EMPTY_APPLICATION_QUERY,
      search: "职位1",
      statuses: ["applied", "interview"],
      dateField: "updatedAt",
      dateFrom: null,
      dateTo: null,
    };
    const started = performance.now();
    const filtered = filterApplications(apps, query);
    const sorted = sortApplications(filtered, [{ field: "updatedAt", direction: "desc" }]);
    const elapsed = performance.now() - started;
    // 设计目标 <50ms；CI 放宽到 200ms。
    console.log(`filter+sort 1000 条实测：${elapsed.toFixed(2)}ms（目标 <50ms）`);
    expect(elapsed).toBeLessThan(200);
    expect(sorted.length).toBeGreaterThan(0);
    void TEST_NOW;
  });
});
