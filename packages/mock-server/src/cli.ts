#!/usr/bin/env node
import { API_ROUTES, HEALTH_ROUTES, resolveContractsDir } from "./contracts.js";
import { createMockServer } from "./server.js";

interface CliArgs {
  port: number;
  contractsDir?: string;
  host?: string;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { port: 4010 };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      i += 1;
      const value = argv[i];
      if (value === undefined) throw new Error(`missing value for ${arg ?? ""}`);
      return value;
    };
    if (arg === "--port" || arg === "-p") {
      args.port = Number.parseInt(next(), 10);
    } else if (arg?.startsWith("--port=")) {
      args.port = Number.parseInt(arg.slice("--port=".length), 10);
    } else if (arg === "--contracts-dir") {
      args.contractsDir = next();
    } else if (arg?.startsWith("--contracts-dir=")) {
      args.contractsDir = arg.slice("--contracts-dir=".length);
    } else if (arg === "--host") {
      args.host = next();
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        [
          "Usage: jdlens-mock [--port <port>] [--host <host>] [--contracts-dir <dir>]",
          "",
          "Options:",
          "  --port, -p         Listen port (default 4010, 0 = ephemeral)",
          "  --host             Bind host (default 127.0.0.1)",
          "  --contracts-dir    Path to packages/contracts (default: ../../contracts",
          "                     relative to this package, or JDLENS_CONTRACTS_DIR)",
        ].join("\n"),
      );
      process.exit(0);
    } else {
      throw new Error(`unknown argument: ${arg ?? ""}`);
    }
  }
  if (!Number.isInteger(args.port) || args.port < 0 || args.port > 65535) {
    throw new Error(`invalid port: ${String(args.port)}`);
  }
  return args;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const mock = createMockServer({ port: args.port, host: args.host, contractsDir: args.contractsDir });
  const port = await mock.listen();

  console.log(`jdlens-mock v2.0.0 listening on http://127.0.0.1:${String(port)}`);
  console.log(`contracts: ${resolveContractsDir(args.contractsDir)}`);
  console.log("");
  console.log("Routes:");
  for (const route of API_ROUTES) {
    const flags = [route.streaming ? "sse" : "", route.multipart ? "multipart" : ""]
      .filter(Boolean)
      .join(",");
    console.log(`  ${route.method} ${route.path}  [${route.capability}${flags ? ` ${flags}` : ""}]`);
  }
  for (const health of HEALTH_ROUTES) {
    console.log(`  GET  ${health}`);
  }
  console.log("");
  console.log("Select scenarios with the X-Mock-Scenario: <fixture-id> header.");

  const shutdown = () => {
    void mock.close().then(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
