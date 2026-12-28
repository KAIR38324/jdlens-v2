"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { Application } from "@jdlens/contract-client/generated";
import type { ApplicationCommandApi } from "./ApplicationsClient";

function values(app: Application) {
  return {
    company: app.company, position: app.position,
    location: app.location ?? "", source: app.source ?? "", url: app.url ?? "",
    appliedAt: app.appliedAt?.slice(0, 10) ?? "",
    contactName: app.contactName ?? "", contactRole: app.contactRole ?? "", contactInfo: app.contactInfo ?? "",
    notes: app.notes, tags: app.tags.join(","),
  };
}
type Field = keyof ReturnType<typeof values>;
type Edits = Partial<Record<Field, string>>;

function patchFor(edits: Edits): Partial<Application> {
  const patch: Partial<Application> = {};
  for (const key of Object.keys(edits) as Field[]) {
    const value = edits[key]!;
    switch (key) {
      case "company":
      case "position":
        patch[key] = value.trim();
        break;
      case "notes":
        patch.notes = value;
        break;
      case "tags":
        patch.tags = value.split(/[,，]/).map(tag => tag.trim()).filter(Boolean);
        break;
      case "appliedAt":
        patch.appliedAt = value ? value + "T09:00:00.000Z" : null;
        break;
      default:
        patch[key] = value || null;
    }
  }
  return patch;
}

/** Overlay edited fields only. An earlier write may finish while the user types
 * in the next field. Never replace that input with the previous response. */
export function useApplicationDraft(application: Application, api: Pick<ApplicationCommandApi, "updateFields">) {
  const latest = useRef(application);
  const [edits, setEdits] = useState<Edits>({});
  const pending = useRef<Edits>({});
  const writing = useRef<Promise<boolean> | null>(null);
  const queued = useRef(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [invalid, setInvalid] = useState<Field | null>(null);
  useLayoutEffect(() => { latest.current = application; }, [application]);

  function edit(key: Field, value: string) {
    const next = { ...pending.current, [key]: value };
    if (!writing.current && value === values(latest.current)[key]) delete next[key];
    pending.current = next;
    setEdits(next);
    if (invalid === key || !Object.keys(next).length) {
      setInvalid(null);
      setFailure(null);
    }
  }

  async function flush() {
    do {
      queued.current = false;
      const snapshot = pending.current;
      if (!Object.keys(snapshot).length) break;
      const patch = patchFor(snapshot);
      const problem = patch.company === "" ? "company" : patch.position === "" ? "position"
        : (patch.tags?.length ?? 0) > 100 ? "tags" : null;
      if (problem) {
        setInvalid(problem);
        setFailure(problem === "tags" ? "标签最多 100 个，请删减后重试。" : problem === "company" ? "请填写公司名称。" : "请填写职位名称。");
        return false;
      }
      try {
        const ok = await api.updateFields(latest.current, patch, record => { latest.current = record; });
        if (!ok) {
          setFailure("记录已在别处更新。当前输入已保留，请核对后重试。");
          return false;
        }
      } catch {
        setFailure("本地保存失败。请检查可用空间后重试，输入仍保留在这里。");
        return false;
      }
      const remaining = { ...pending.current };
      for (const key of Object.keys(snapshot) as Field[]) {
        if (remaining[key] === snapshot[key]) delete remaining[key];
      }
      pending.current = remaining;
      setEdits(remaining);
      setSaved(true);
    } while (queued.current);
    return true;
  }

  function save() {
    if (writing.current) {
      queued.current = true;
      return writing.current;
    }
    if (!Object.keys(pending.current).length) return Promise.resolve(true);
    setSaving(true);
    setInvalid(null);
    setFailure(null);
    writing.current = flush().finally(() => {
      writing.current = null;
      setSaving(false);
    });
    return writing.current;
  }
  return {
    draft: { ...values(application), ...edits }, dirty: Object.keys(edits).length > 0,
    edit, save, saving, saved, failure, invalid,
  };
}
