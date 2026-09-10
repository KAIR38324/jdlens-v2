import { defineConfig } from "wxt";

export default defineConfig({
  srcDir: ".",
  manifest: {
    name: "JDLens",
    description: "JDLens V2 job description capture companion (M5 F08).",
    permissions: ["activeTab", "scripting", "storage"],
  },
});
