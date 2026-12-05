// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { consecutivePaperPoints, splitPaperEntry } from "../app/_lib/paper/entry-continuations";

function setup(vertical: boolean) {
  const host = document.createElement("ol");
  const row = document.createElement("li");
  row.setAttribute("data-paper-entry", "");
  row.innerHTML = "<h3>原条目</h3><ul></ul><footer>附注</footer>";
  host.append(row);
  const list = row.querySelector("ul")!;
  for (let index = 0; index < 10; index++) {
    const point = document.createElement("li");
    point.setAttribute("data-paper-point", "");
    point.textContent = String(index + 1);
    vi.spyOn(point, "getBoundingClientRect").mockReturnValue(new DOMRect(0, vertical ? 20 + 10 * index : 20, 100, 10));
    list.append(point);
  }
  vi.spyOn(row, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 150));
  const measure = vi.fn((slice: HTMLElement) => {
    expect(host.firstElementChild).toBe(slice);
    return slice.querySelectorAll("[data-paper-point]").length * 10
      + (slice.querySelector("h3") ? 20 : 0) + (slice.querySelector("footer") ? 30 : 0);
  });
  return { row, host, measure };
}

it("uses nearby cuts while measuring the actual height with the heading and final note", () => {
  const { row, host, measure } = setup(true);
  const slices = splitPaperEntry(row, consecutivePaperPoints(row), 53, 80, measure);

  expect(slices.map(slice => slice.height)).toEqual([50, 60, 40]);
  expect(slices.map(slice => Array.from(slice.el.querySelectorAll("[data-paper-point]"), point => point.textContent)))
    .toEqual([["1", "2", "3"], ["4", "5", "6", "7", "8", "9"], ["10"]]);
  expect(slices[0]!.el.querySelector("h3")?.textContent).toBe("原条目");
  expect(slices[2]!.el.querySelector("footer")?.textContent).toBe("附注");
  expect(measure).toHaveBeenCalledTimes(5);
  expect(host.firstElementChild).toBe(row);
});

it("uses measured cuts when the original points do not have separate vertical positions", () => {
  const { row, host, measure } = setup(false);
  const points = consecutivePaperPoints(row);

  expect(splitPaperEntry(row, points, 53, 80, measure).map(slice => slice.height)).toEqual([50, 60, 40]);
  expect(splitPaperEntry(row, points, 25, 80, measure)).toEqual([]);
  expect(host.firstElementChild).toBe(row);
  expect(consecutivePaperPoints(row)).toEqual(points);
});
