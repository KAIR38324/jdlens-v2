import { buildApp } from "./app.js";

const app = buildApp();
const port = Number.parseInt(process.env.PORT ?? "3001", 10);
const host = process.env.HOST ?? "127.0.0.1";

void app.listen({ port, host }).catch(async () => {
  await app.close();
  process.exitCode = 1;
});
