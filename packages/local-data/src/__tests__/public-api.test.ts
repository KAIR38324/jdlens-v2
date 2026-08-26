/**
 * Public API boundary guard (M0-Frontend-Contract-Review §5.1/§5.3/§5.4).
 *
 * The secrets and business Dexie databases must stay unreachable from outside
 * the package: no exported DB classes, no raw-record types carrying the full
 * apiKey, no `getRawKey`-style accessors, and no reachable `db` property on
 * the gateways (compile-time `private` alone would still leak at runtime, so
 * the gateways use ECMAScript-private fields).
 *
 * Two layers of checks:
 *  1. static — the public entry source must not mention the forbidden
 *     identifiers (catches re-exports added later);
 *  2. runtime — the imported module namespace and live gateway instances
 *     must not expose them.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import * as publicApi from "../index.js";
import { SecretsGateway } from "../index.js";
import { uniqueDbName } from "./helpers.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENTRY = path.resolve(HERE, "..", "index.ts");

/** Whole-word forbidden identifiers in the public entry point. */
const FORBIDDEN_IDENTIFIERS = [
  "BusinessDatabase",
  "SecretsDatabase",
  "ProviderConfigRecord",
];

const gateways: SecretsGateway[] = [];

afterEach(() => {
  while (gateways.length > 0) gateways.pop()?.close();
});

describe("public API boundary", () => {
  it("does not export the raw Dexie classes or raw-record types (static)", () => {
    const source = readFileSync(ENTRY, "utf8");
    // Strip comments so docblocks explaining the boundary cannot trip it.
    const code = source
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    for (const name of FORBIDDEN_IDENTIFIERS) {
      // \b keeps BusinessDatabaseOptions (a harmless options type) legal
      // while forbidding the BusinessDatabase class itself.
      expect(code).not.toMatch(new RegExp(`\\b${name}\\b`));
    }
    expect(code.toLowerCase()).not.toContain("getrawkey");
  });

  it("does not expose the raw Dexie classes at runtime", () => {
    const namespace = publicApi as Record<string, unknown>;
    expect(namespace["BusinessDatabase"]).toBeUndefined();
    expect(namespace["SecretsDatabase"]).toBeUndefined();
    for (const key of Object.keys(namespace)) {
      expect(key.toLowerCase()).not.toContain("getrawkey");
    }
  });

  it("gateways expose no reachable database handle", () => {
    const gateway = new SecretsGateway({ name: uniqueDbName("secrets-boundary") });
    gateways.push(gateway);
    const instance = gateway as unknown as Record<string, unknown>;
    expect("db" in instance).toBe(false);
    expect(instance["db"]).toBeUndefined();
    expect(Object.keys(instance)).not.toContain("db");
  });

  it("secrets surface is exactly masked-read / write / delete / lifecycle", () => {
    const gateway = new SecretsGateway({ name: uniqueDbName("secrets-boundary") });
    gateways.push(gateway);
    for (const method of [
      "putProviderConfig",
      "getMasked",
      "listMasked",
      "deleteProviderConfig",
      "clearAll",
      "close",
    ]) {
      expect(typeof (gateway as unknown as Record<string, unknown>)[method]).toBe("function");
    }
    const proto = Object.getPrototypeOf(gateway) as Record<string, unknown>;
    for (const key of Object.getOwnPropertyNames(proto)) {
      expect(key.toLowerCase()).not.toContain("raw");
    }
  });
});
