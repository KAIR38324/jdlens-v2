import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { CustomResume } from "@jdlens/contract-client/generated/current";
import { CommandStack, createFieldUpdateCommand, createPaperCommand, createReorderCommand, createSetHiddenCommand, createTemplateCommand } from "../commands.js";

function asset(): CustomResume {
  return JSON.parse(readFileSync(new URL("../../../contracts/fixtures/v2.1/custom-facts.json", import.meta.url), "utf8")) as CustomResume;
}

describe("asset command isolation", () => {
  it("retains historical metadata through all command families and isolated undo/redo", () => {
    const source = asset();
    const before = structuredClone(source);
    const stack = new CommandStack<CustomResume>();
    const bullets = ["用户后续补充的表达"];
    let next = stack.execute(source, createFieldUpdateCommand("/content/work/0/bullets", bullets));
    bullets[0] = "调用者后来修改";
    expect(next.content.work[0]!.bullets).toEqual(["用户后续补充的表达"]);
    expect(next.sourceContentSnapshot).toEqual(before.sourceContentSnapshot);
    next.sourceContentSnapshot.basics.fullName = "修改返回值";
    expect(source).toEqual(before);
    next = stack.undo(next).resume;
    next.content.work[0]!.bullets[0] = "修改撤销返回值";
    next = stack.redo(next).resume;
    expect(next.content.work[0]!.bullets).toEqual(["用户后续补充的表达"]);
    for (const command of [createTemplateCommand<CustomResume>("stack-ledger"), createPaperCommand<CustomResume>("Letter"), createSetHiddenCommand<CustomResume>("work", true), createReorderCommand<CustomResume>("sectionOrder", 0, 1)]) {
      const previous = structuredClone(next);
      next = stack.execute(next, command);
      expect(next.selection).toEqual(previous.selection);
      expect(next.creationMeta).toEqual(previous.creationMeta);
      expect(next.assemblyTaskId).toBe(previous.assemblyTaskId);
      const undone = stack.undo(next).resume;
      expect(undone).toEqual(previous);
      next = stack.redo(undone).resume;
    }
  });

  it("rejects provenance, prototype and invalid array paths without recording a command", () => {
    const source = asset();
    const before = structuredClone(source);
    const stack = new CommandStack<CustomResume>();
    for (const path of ["/sourceContentSnapshot/basics/fullName", "/meta/id", "/content/__proto__/polluted", "/content/work/-1/title", "/content/work/200/title", "/content/work/0/bullets/1.5"]) {
      expect(() => stack.execute(source, createFieldUpdateCommand(path, "越界"))).toThrow();
    }
    expect(stack.canUndo).toBe(false);
    expect(source).toEqual(before);
  });

  it("undo of an already-hidden section preserves its prior state", () => {
    const source = asset();
    source.presentation.hiddenSections = ["work"];
    const command = createSetHiddenCommand<CustomResume>("work", true);
    expect(command.revert(command.apply(source))).toEqual(source);
  });
});
