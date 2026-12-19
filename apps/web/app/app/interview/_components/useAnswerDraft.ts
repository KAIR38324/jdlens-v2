import { useCallback, useEffect, useRef, useState } from "react";
import type { BusinessGateway } from "@jdlens/local-data";
import type { MockInterviewSession } from "@jdlens/contract-client/generated";
import { openTurnOf } from "../_lib/interview-mock";

// A quick return to the list and back must wait for the previous editor's last write.
const pending = new Map<string, Promise<void>>();

function draftId(session: MockInterviewSession) {
  const turn = openTurnOf(session);
  return turn && session.status !== "completed"
    ? "interview-answer:" + JSON.stringify([session.meta.id, session.jdId, session.resumeId, turn.turnId])
    : null;
}

export async function deleteAnswerDraft(gateway: BusinessGateway, session: MockInterviewSession) {
  const id = draftId(session);
  if (!id) return;
  await pending.get(id);
  const row = await gateway.getTaskState(id);
  if (row) await gateway.deleteTaskStateCAS(id, row.updatedAt);
}

type Editor = {
  id: string;
  stamp: string | null;
};

export function useAnswerDraft(gateway: BusinessGateway, session: MockInterviewSession) {
  const id = draftId(session);
  const editor = useRef<Editor | null>(null);
  const [state, setState] = useState({ id: "", answer: "", status: "" });

  useEffect(() => {
    if (!id) return;
    let active = true;
    async function load(key: string) {
      try {
        await pending.get(key);
        const row = await gateway.getTaskState(key);
        if (!active) return;
        editor.current = { id: key, stamp: row?.updatedAt ?? null };
        const answer = row?.payload.answer;
        setState({ id: key, answer: typeof answer === "string" ? answer : "", status: answer ? "已恢复本地草稿" : "" });
      } catch {
        if (active) setState({ id: key, answer: "", status: "无法读取本地草稿，请刷新重试" });
      }
    }
    void load(id);
    return () => { active = false; editor.current = null; };
  }, [gateway, id]);

  const change = useCallback((answer: string) => {
    const current = editor.current;
    if (!id || current?.id !== id) return;
    setState({ id, answer, status: "正在保存草稿…" });
    const write = Promise.resolve(pending.get(id)).then(async () => {
      if (answer) {
        const saved = await gateway.saveTaskStateCAS({
          id, kind: "aiTask", status: "draft", expiresAt: null, payload: { answer },
        }, current.stamp);
        current.stamp = saved.updatedAt;
      } else if (current.stamp) {
        await gateway.deleteTaskStateCAS(id, current.stamp);
        current.stamp = null;
      }
    });
    const finish = (status: string) => {
      if (pending.get(id) !== settled) return;
      pending.delete(id);
      if (editor.current === current) setState({ id: current.id, answer, status });
    };
    const settled = write.then(
      () => finish(answer ? "草稿已保存到本地" : ""),
      () => finish("草稿未保存，请复制回答后再离开"),
    );
    pending.set(id, settled);
  }, [gateway, id]);

  const failed = state.id === id && state.status.startsWith("草稿未保存");
  const unsaved = failed || (state.id === id && state.status === "正在保存草稿…");
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
    // Next links can unmount this editor without issuing beforeunload.
    const blockLink = (event: MouseEvent) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link || link.getAttribute("target") === "_blank" || link.hasAttribute("download")) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    const blockNavigation = (event: Event) => {
      if (event.cancelable) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", blockLink, true);
    navigation?.addEventListener("navigate", blockNavigation);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", blockLink, true);
      navigation?.removeEventListener("navigate", blockNavigation);
    };
  }, [unsaved]);

  return {
    answer: state.id === id ? state.answer : "",
    status: state.id === id ? state.status : "正在读取本地草稿…",
    disabled: state.id !== id || state.status.startsWith("无法读取"),
    unsaved,
    failed,
    change,
  };
}
