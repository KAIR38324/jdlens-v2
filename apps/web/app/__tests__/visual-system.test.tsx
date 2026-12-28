import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { glyphs } from "@jdlens/ui/icons";
import { DeskIllustration, illustrationNames } from "../_ui/DeskIllustration";
import { WorkIcon } from "../app/_components/WorkIcon";

describe("JDLens visual system", () => {
  it("keeps UI surfaces flat in app, guide, catalog and shared styles", () => {
    const failures: string[] = [];
    for (const directory of ["app", "public/guide", "design", "../../packages/ui/src"]) {
      for (const path of readdirSync(directory, { recursive: true, encoding: "utf8" })) {
        if (!path.endsWith(".css")) continue;
        const file = join(directory, path);
        const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
        if (/(?:linear|radial|conic)-gradient\s*\(/i.test(css)) failures.push(file);
      }
    }
    expect(failures).toEqual([]);
  });

  it("routes form choices through the keyboard and touch aware field components", () => {
    const failures: string[] = [];
    for (const root of ["app", "design"]) {
      for (const path of readdirSync(root, { recursive: true, encoding: "utf8" })) {
        const file = join(root, path).replaceAll("\\", "/");
        if (!file.endsWith(".tsx") || file.includes("/__tests__/") ||
          /\/app\/_components\/fields\/(SelectField|DateField)\.tsx$/.test(file)) continue;
        const source = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
        if (/<(?:select|datalist)\b|<input\b[^>]*?\btype\s*=\s*["'](?:date|datetime-local|time|month|week)["']/.test(source)) {
          failures.push(file);
        }
      }
    }
    expect(failures).toEqual([]);
  });

  it("renders every pictogram as local, decorative vector geometry", () => {
    for (const name of Object.keys(glyphs) as (keyof typeof glyphs)[]) {
      const icon = renderToStaticMarkup(<WorkIcon name={name} />);
      expect(icon, name).toContain('viewBox="0 0 24 24"');
      expect(icon, name).toContain('aria-hidden="true"');
      expect(icon, name).toMatch(/<path [^>]*d="[^"]+"/);
      expect(icon, name).not.toMatch(/href=|<image|<text|gradient/i);
    }
  });

  it("exports distinct standalone scenes without bitmap, font or network dependencies", () => {
    const scenes = illustrationNames.map(name => {
      const svg = renderToStaticMarkup(<DeskIllustration name={name} />);
      expect(svg, name).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(svg, name).not.toMatch(/href=|<image|<text|gradient/i);
      return svg.slice(svg.indexOf(">") + 1);
    });
    expect(new Set(scenes).size).toEqual(illustrationNames.length);
  });
});
