// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { emptyResumeContent } from "@jdlens/domain";
import { Dialog } from "../app/_components/Dialog";
import { ZoomedSheets } from "../app/_components/ZoomedSheets";
import { buildRenderModel } from "../app/_lib/render/model";
import { preferredScrollBehavior } from "../app/_lib/motion";
import { lockDocumentScroll } from "../app/_lib/scroll-lock";
import { readLibraryView, rememberLibraryView } from "../app/resumes/_lib/library-view";

vi.mock("../app/_components/PaginatedPaper", () => ({ PaginatedPaper: () => <div>Paper</div> }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("UX stability primitives", () => {
  it("keeps the focused field through parent rerenders and returns to the trigger", () => {
    function Example() {
      const [open, setOpen] = useState(false);
      const [value, setValue] = useState("");
      return <><button onClick={() => setOpen(true)}>Open</button><Dialog open={open} title="Edit" onClose={() => setOpen(false)}><input aria-label="First" /><input aria-label="Notes" value={value} onChange={(event) => setValue(event.target.value)} /></Dialog></>;
    }
    render(<Example />);
    const trigger = screen.getByRole("button", { name: "Open" });
    trigger.focus();
    fireEvent.click(trigger);
    const notes = screen.getByRole("textbox", { name: "Notes" });
    notes.focus();
    fireEvent.change(notes, { target: { value: "typed" } });
    expect(document.activeElement).toBe(notes);
    expect(document.documentElement.style.overflow).toBe("hidden");
    fireEvent.keyDown(notes, { key: "Tab" });
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "First" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("keeps a required decision open for Escape and backdrop interactions", () => {
    const close = vi.fn();
    const { container } = render(<Dialog open title="Required" dismissible={false} onClose={close}><input aria-label="Value" /></Dialog>);
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.mouseDown(container.firstElementChild!);
    expect(close).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("restores previous document styles only after the final lock releases", () => {
    document.documentElement.style.overflow = "auto";
    document.documentElement.style.paddingRight = "3px";
    document.body.style.overflow = "scroll";
    const first = lockDocumentScroll();
    const second = lockDocumentScroll();
    first(); first();
    expect(document.documentElement.style.overflow).toBe("hidden");
    second();
    expect(document.documentElement.style.overflow).toBe("auto");
    expect(document.documentElement.style.paddingRight).toBe("3px");
    expect(document.body.style.overflow).toBe("scroll");
    document.documentElement.style.overflow = "";
    document.documentElement.style.paddingRight = "";
    document.body.style.overflow = "";
  });

  it.each(["A4", "Letter"] as const)("reserves a complete %s sheet even in server HTML", (paper) => {
    const model = buildRenderModel(emptyResumeContent(), { paper, templateId: "inkline-ats", sectionOrder: [], hiddenSections: [] });
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<ZoomedSheets model={model} scale={0.5} />);
    const outer = host.querySelector<HTMLElement>(".resume-zoom-outer")!;
    const expected = paper === "A4" ? { width: 210, height: 297 } : { width: 215.9, height: 279.4 };
    expect(parseFloat(outer.style.width)).toBeCloseTo(expected.width * 96 / 25.4 / 2);
    expect(parseFloat(outer.style.height)).toBeCloseTo(expected.height * 96 / 25.4 / 2);
  });

  it("reads the current reduced motion preference at each scroll action", () => {
    let reduce = false;
    vi.stubGlobal("matchMedia", () => ({ matches: reduce }));
    expect(preferredScrollBehavior()).toBe("smooth");
    reduce = true;
    expect(preferredScrollBehavior()).toBe("auto");
  });

  it("isolates history entry UI snapshots, copies them, and bounds memory", () => {
    const view = { query: "", typeFilter: "master" as const, showArchived: true, scrollY: 700 };
    rememberLibraryView("entry-a", view);
    view.scrollY = 0;
    expect(readLibraryView("entry-a")?.scrollY).toBe(700);
    expect(readLibraryView("entry-b")).toBeUndefined();
    for (let i = 0; i < 20; i++) rememberLibraryView(`entry-${i}`, view);
    expect(readLibraryView("entry-a")).toBeUndefined();
    expect(Object.keys(readLibraryView("entry-19")!)).toEqual(["query", "typeFilter", "showArchived", "scrollY"]);
  });
});
