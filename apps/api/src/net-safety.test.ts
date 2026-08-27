import assert from "node:assert/strict";
import test from "node:test";
import { ApiError } from "./errors.js";
import { blockedAddressReason, normalizeUrl, resolveUrlTarget } from "./net-safety.js";

test("URL/IP policy blocks every restricted address class with a fixed table", () => {
  const blocked = [
    "0.0.0.0", "10.0.0.1", "127.0.0.1", "169.254.169.254", "172.16.0.1", "192.168.1.1",
    "100.64.0.1", "198.18.0.1", "192.0.2.1", "198.51.100.1", "203.0.113.1", "224.0.0.1", "255.255.255.255",
    "::", "::1", "fc00::1", "fe80::1", "ff00::1", "2001:db8::1", "::ffff:10.0.0.1",
  ];
  for (const address of blocked) assert.ok(blockedAddressReason(address), address);
  assert.equal(blockedAddressReason("8.8.8.8"), undefined);
  assert.equal(blockedAddressReason("2606:4700:4700::1111"), undefined);
});

test("public URL normalization rejects scheme, userinfo, fragment, IP literal, ambiguous numeric IP, Unicode host, and nonstandard port", () => {
  const invalid = [
    "file:///etc/passwd", "https://user:pass@example.com/job", "https://example.com/job#fragment",
    "http://127.0.0.1/job", "http://2130706433/job", "https://例子.测试/job", "https://example.com:8443/job",
    "https://example.com%2f@evil.invalid/job",
  ];
  for (const url of invalid) assert.throws(() => normalizeUrl(url, { purpose: "fetch" }), (error: unknown) => error instanceof ApiError && error.code.startsWith("SECURITY_"), url);
  assert.equal(normalizeUrl("https://jobs.example.com/opening", { purpose: "fetch" }).hostname, "jobs.example.com");
});

test("DNS policy rejects a hostname when any A/AAAA result is restricted", async () => {
  await assert.rejects(
    resolveUrlTarget("https://jobs.example.com/opening", { purpose: "fetch" }, async () => [
      { address: "93.184.216.34", family: 4 }, { address: "10.0.0.8", family: 4 },
    ]),
    (error: unknown) => error instanceof ApiError && error.code === "SECURITY_PRIVATE_ADDRESS_BLOCKED",
  );
});

test("DNS resolution has an independent bounded deadline and observes cancellation", async () => {
  const never = async (): Promise<never> => new Promise(() => undefined);
  await assert.rejects(
    resolveUrlTarget("https://public.example/job", { purpose: "fetch", dnsTimeoutMs: 10 }, never),
    (error: unknown) => error instanceof ApiError && error.code === "NETWORK_DNS_FAILED",
  );
  const controller = new AbortController();
  const pending = resolveUrlTarget("https://public.example/job", { purpose: "fetch", dnsTimeoutMs: 1_000 }, never, controller.signal);
  controller.abort();
  await assert.rejects(pending, (error: unknown) => error instanceof ApiError && error.code === "TIMEOUT");
});

test("development HTTP permits only loopback hostnames and addresses", async () => {
  const policy = { purpose: "fetch" as const, allowDevelopmentLoopbackHttp: true, allowIpLiteral: true };
  const localhost = await resolveUrlTarget("http://localhost:4010/job", policy, async () => [{ address: "127.0.0.1", family: 4 }]);
  assert.equal(localhost.selected.address, "127.0.0.1");
  assert.equal((await resolveUrlTarget("http://127.0.0.1:4010/job", policy)).selected.address, "127.0.0.1");
  assert.equal((await resolveUrlTarget("http://[::1]:4010/job", policy)).selected.address, "::1");

  for (const [url, records] of [
    ["http://example.com:8080/job", [{ address: "93.184.216.34", family: 4 as const }]],
    ["http://public.example:8080/job", [{ address: "8.8.8.8", family: 4 as const }]],
    ["http://private.example:8080/job", [{ address: "10.0.0.8", family: 4 as const }]],
    ["http://link-local.example:8080/job", [{ address: "169.254.169.254", family: 4 as const }]],
    ["http://mixed.example:8080/job", [{ address: "127.0.0.1", family: 4 as const }, { address: "8.8.8.8", family: 4 as const }]],
  ] as const) {
    await assert.rejects(resolveUrlTarget(url, policy, async () => records), (error: unknown) => error instanceof ApiError && error.code === "SECURITY_PRIVATE_ADDRESS_BLOCKED", url);
  }
  await assert.rejects(resolveUrlTarget("http://8.8.8.8:8080/job", policy), (error: unknown) => error instanceof ApiError && error.code === "SECURITY_PRIVATE_ADDRESS_BLOCKED");
});

test("fixed-seed private-address fuzz cases remain blocked", () => {
  let state = 20260826;
  const next = () => { state = (state * 1664525 + 1013904223) >>> 0; return state; };
  for (let index = 0; index < 256; index += 1) {
    const address = `10.${next() % 256}.${next() % 256}.${next() % 256}`;
    assert.ok(blockedAddressReason(address), address);
  }
});
