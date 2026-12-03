import { describe, expect, it } from "vitest";
import type { Resume } from "@jdlens/contract-client/generated";
import {
  CommandStack,
  createFieldUpdateCommand,
  createReorderCommand,
  createSetHiddenCommand,
  createTemplateCommand,
} from "../commands.js";
import { emptyResumeContent } from "../wizard.js";

const NOW = "2026-08-26T08:00:00.000Z";

function makeResume(): Resume {
  return {
    meta: {
      id: crypto.randomUUID(),
      schemaVersion: "2.0.0",
      revision: 1,
      createdAt: NOW,
      updatedAt: NOW,
      archivedAt: null,
    },
    name: "母版",
    language: "zh-CN",
    targetRoles: [],
    content: {
      ...emptyResumeContent(),
      basics: { fullName: "张三", summary: "" },
      work: [
        { itemId: "a", title: "第一", bullets: [] },
        { itemId: "b", title: "第二", bullets: [] },
        { itemId: "c", title: "第三", bullets: [] },
      ],
    },
    presentation: {
      templateId: "ats-minimal",
      paper: "A4",
      appearance: {},
      sectionOrder: ["work", "education", "skills"],
      hiddenSections: [],
    },
    completeness: 0.5,
    warnings: [],
    lastCheckedAt: null,
    status: "active",
  };
}

describe("CommandStack", () => {
  it("executes, undoes and redoes field updates", () => {
    const stack = new CommandStack();
    const original = makeResume();
    let state = stack.execute(original, createFieldUpdateCommand("/content/basics/fullName", "李四"));
    expect(state.content.basics.fullName).toBe("李四");
    expect(original.content.basics.fullName).toBe("张三"); // immutable

    expect(stack.canUndo).toBe(true);
    state = stack.undo(state).resume;
    expect(state.content.basics.fullName).toBe("张三");

    expect(stack.canRedo).toBe(true);
    state = stack.redo(state).resume;
    expect(state.content.basics.fullName).toBe("李四");
  });

  it("a new command truncates the redo branch", () => {
    const stack = new CommandStack();
    let state = makeResume();
    state = stack.execute(state, createFieldUpdateCommand("/name", "A"));
    state = stack.undo(state).resume;
    state = stack.execute(state, createFieldUpdateCommand("/name", "B"));
    expect(stack.canRedo).toBe(false);
    expect(state.name).toBe("B");
  });

  it("reports a command's own position until it is discarded, evicted, or cleared", () => {
    const stack = new CommandStack(1);
    const first = createFieldUpdateCommand("/name", "A");
    const second = createFieldUpdateCommand("/name", "B");
    const third = createFieldUpdateCommand("/name", "C");

    let state = stack.execute(makeResume(), first);
    expect(stack.getCommandState(first.id)).toBe("applied");
    state = stack.undo(state).resume;
    expect(stack.getCommandState(first.id)).toBe("undone");
    state = stack.redo(state).resume;
    expect(stack.getCommandState(first.id)).toBe("applied");
    state = stack.undo(state).resume;
    state = stack.execute(state, second);
    expect(stack.getCommandState(first.id)).toBeUndefined();
    expect(stack.getCommandState(second.id)).toBe("applied");

    stack.execute(state, third);
    expect(stack.getCommandState(second.id)).toBeUndefined();
    stack.clear();
    expect(stack.getCommandState(third.id)).toBeUndefined();
  });

  it("undo/redo on empty stack is a no-op", () => {
    const stack = new CommandStack();
    const state = makeResume();
    expect(stack.undo(state).resume).toBe(state);
    expect(stack.redo(state).resume).toBe(state);
  });

  it("caps history at the configured limit", () => {
    const stack = new CommandStack(3);
    let state = makeResume();
    for (let i = 0; i < 5; i += 1) {
      state = stack.execute(state, createFieldUpdateCommand("/name", `n${i}`));
    }
    let undos = 0;
    while (stack.canUndo) {
      state = stack.undo(state).resume;
      undos += 1;
    }
    expect(undos).toBe(3);
    expect(state.name).toBe("n1");
  });
});

describe("reorder command", () => {
  it("moves entries and reverts symmetrically", () => {
    const stack = new CommandStack();
    const original = makeResume();
    let state = stack.execute(original, createReorderCommand("work", 0, 2));
    expect(state.content.work.map((w) => w.title)).toEqual(["第二", "第三", "第一"]);
    state = stack.undo(state).resume;
    expect(state.content.work.map((w) => w.title)).toEqual(["第一", "第二", "第三"]);
  });

  it("reorders presentation.sectionOrder", () => {
    const resume = makeResume();
    const state = createReorderCommand("sectionOrder", 0, 2).apply(resume);
    expect(state.presentation.sectionOrder).toEqual(["education", "skills", "work"]);
  });
});

describe("hidden sections", () => {
  it("hide is reversible and never deletes content (F05-AC03)", () => {
    const resume = makeResume();
    const hidden = createSetHiddenCommand("work", true).apply(resume);
    expect(hidden.presentation.hiddenSections).toEqual(["work"]);
    expect(hidden.content.work).toHaveLength(3); // content intact
    const restored = createSetHiddenCommand("work", false).apply(hidden);
    expect(restored.presentation.hiddenSections).toEqual([]);
  });

  it("hiding twice does not duplicate the key", () => {
    const resume = makeResume();
    const once = createSetHiddenCommand("work", true).apply(resume);
    const twice = createSetHiddenCommand("work", true).apply(once);
    expect(twice.presentation.hiddenSections).toEqual(["work"]);
  });
});

describe("template command", () => {
  it("switches templateId without touching content, and reverts", () => {
    const resume = makeResume();
    const command = createTemplateCommand("engineering-grid");
    const switched = command.apply(resume);
    expect(switched.presentation.templateId).toBe("engineering-grid");
    expect(switched.content).toBe(resume.content); // same reference: untouched
    expect(command.revert(switched).presentation.templateId).toBe("ats-minimal");
  });
});
