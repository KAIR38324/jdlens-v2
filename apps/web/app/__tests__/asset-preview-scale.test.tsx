// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CustomResume } from "@jdlens/contract-client/generated/current";
import { createBusinessGateway, type BusinessGateway } from "@jdlens/local-data";

const state = vi.hoisted(() => ({ id: "", gateway: null as BusinessGateway | null }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: state.id }), useSearchParams: () => new URLSearchParams() }));
vi.mock("../app/_lib/runtime", () => ({ getBusinessGateway: () => state.gateway }));
import { PreviewClient } from "../app/resumes/[id]/preview/_components/PreviewClient";

const opened: BusinessGateway[] = [];
let stageWidth = 728;

// Controlled physical geometry exercises the actual preview/ZoomedSheets/paginator
// chain. Browser font metrics and real PDF parity remain independent root checks.
function physicalHeight(element: HTMLElement): number {
  if (element.tagName === "HEADER") return 40;
  if (element.tagName === "ARTICLE") {
    return [...element.children].reduce((height, child) => height + physicalHeight(child as HTMLElement), 0);
  }
  if (element.tagName === "SECTION") {
    const list = element.querySelector(":scope > ol");
    return list ? 20 + list.children.length * 234 : 20;
  }
  if (element.tagName === "OL") return element.children.length * 234;
  if (element.tagName === "LI" && element.parentElement?.tagName === "OL") return 234;
  return 0;
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => stageWidth);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const zoom = this.closest<HTMLElement>(".resume-zoom");
    const scale = Number(zoom?.style.transform.match(/scale\(([^)]+)\)/)?.[1] ?? 1);
    const unscale = this.closest(".pp-measure")
      ? Number(zoom?.style.getPropertyValue("--jdlens-zoom-unscale") || 1)
      : 1;
    const factor = scale * unscale;
    const top = this.tagName === "LI" && this.parentElement?.tagName === "OL"
      ? [...this.parentElement.children].indexOf(this) * 234 * factor
      : 0;
    const height = physicalHeight(this) * factor;
    return { x: 0, y: top, top, left: 0, right: 816 * factor, bottom: top + height, width: 816 * factor, height, toJSON() { return {}; } };
  });
});
afterEach(() => {
  cleanup();
  for (const db of opened.splice(0)) db.close();
  state.gateway = null;
  vi.restoreAllMocks();
});

async function ready() {
  const db = createBusinessGateway({ name: `asset-preview-scale-${crypto.randomUUID()}` });
  opened.push(db);
  const asset = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/custom-facts.json", "utf8")) as CustomResume;
  const entry = asset.content.work[0]!;
  asset.content.work = Array.from({ length: 12 }, (_, index) => ({
    ...entry,
    itemId: crypto.randomUUID(),
    title: `合成经历 ${index + 1}`,
    bullets: Array.from({ length: 5 }, (_, bullet) => `合成中文 English bullet ${index + 1}-${bullet + 1}`),
  }));
  asset.presentation = { ...asset.presentation, templateId: "inkline-ats", paper: "A4" };
  await db.create("customResumes", asset);
  state.id = asset.meta.id;
  state.gateway = db;
  render(<PreviewClient />);
  await screen.findByRole("heading", { name: `${asset.name} · 预览` });
  fireEvent.change(screen.getByRole("combobox", { name: "密度" }), { target: { value: "standard" } });
}

async function expectPages(paper: "A4" | "Letter", pages: number) {
  fireEvent.change(screen.getByRole("combobox", { name: "纸张" }), { target: { value: paper } });
  await waitFor(() => expect(screen.getByTestId("page-indicator").textContent).toBe(`第 1 / ${pages} 页`));
  const zoom = document.querySelector<HTMLElement>(".resume-zoom")!;
  const scale = Number(zoom.style.transform.match(/scale\(([^)]+)\)/)![1]);
  expect(scale * Number(zoom.style.getPropertyValue("--jdlens-zoom-unscale"))).toBeCloseTo(1);
}

describe("custom preview preserves physical pagination under visual zoom", () => {
  for (const width of [728, 512, 358]) {
    it(`keeps A4/Letter page counts at fit width ${width} and actual size`, async () => {
      stageWidth = width;
      await ready();
      await expectPages("Letter", 4);
      await expectPages("A4", 3);
      fireEvent.click(screen.getByRole("button", { name: "实际大小" }));
      await expectPages("Letter", 4);
      await expectPages("A4", 3);
      // JSDOM does not apply the responsive visibility of the two fit labels.
      fireEvent.click(screen.getByRole("button", { name: /适宽/ }));
      await expectPages("Letter", 4);
      await expectPages("A4", 3);
    });
  }
});
