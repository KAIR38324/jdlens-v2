"use client";

import { useMemo, useState } from "react";
import type { JD, JdFieldEvidence } from "@jdlens/contract-client/generated";
import { diffJdAnalysis, type JdFieldDiff } from "@jdlens/domain";
import { Dialog } from "../../../_components/Dialog";

export const JD_FIELD_LABEL: Record<string, string> = {
  title: "岗位标题",
  company: "公司",
  location: "地点",
  employmentType: "雇佣类型",
  seniority: "职级",
  department: "部门",
  salaryRange: "薪资范围",
  experienceYears: "经验要求",
  responsibilities: "岗位职责",
  requirements: "任职要求",
  preferredQualifications: "加分项",
  hardSkills: "硬技能",
  softSkills: "软技能",
  education: "教育要求",
  languageRequirements: "语言要求",
  keywords: "关键词",
};

export const SOURCE_LABEL: Record<JdFieldEvidence["source"] | "none", string> = {
  extracted: "原文提取",
  inferred: "推断",
  user: "我的修改",
  unavailable: "未识别",
  unknown: "未知来源",
  none: "无证据",
};

/** Renders a scalar/array candidate or current value as readable text. */
export function formatJdValue(value: unknown): string {
  if (value === null || value === undefined) return "（空）";
  if (Array.isArray(value)) return value.length === 0 ? "（空）" : value.map(String).join("；");
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if ("minimumYears" in record || "maximumYears" in record) {
      const min = record.minimumYears ?? "不限";
      const max = record.maximumYears ?? "不限";
      return `${min}–${max} 年`;
    }
    if ("currency" in record) {
      const min = record.minimum ?? "不限";
      const max = record.maximum ?? "不限";
      return `${min}–${max} ${String(record.currency)}/${String(record.period)}`;
    }
    return JSON.stringify(value);
  }
  return String(value);
}

/**
 * API-06 diff review (F07-AC05): current vs candidate per field. source=user
 * fields are pinned to "保留我的修改" and can never be adopted over; the
 * apply step double-checks via applyJdAnalysis's own guard.
 */
export function JdAnalysisReview({
  jd,
  result,
  adopted,
  onToggle,
  onAdoptAll,
  onApply,
  onDiscard,
  busy,
}: {
  jd: JD;
  result: Parameters<typeof diffJdAnalysis>[1];
  adopted: ReadonlySet<string>;
  onToggle: (fieldPath: string, adopt: boolean) => void;
  onAdoptAll: () => void;
  onApply: () => void;
  onDiscard: () => void;
  busy: boolean;
}) {
  const diffs = useMemo(() => diffJdAnalysis(jd, result), [jd, result]);
  const [showUnchanged, setShowUnchanged] = useState(false);
  const visible = diffs.filter((diff) => showUnchanged || diff.changed);
  const adoptedCount = diffs.filter(
    (diff) => adopted.has(diff.fieldPath) && !diff.protectedUserEdit && !diff.candidateUnavailable,
  ).length;

  return (
    <Dialog
      open
      title="分析结果差异审核"
      onClose={onDiscard}
      scrollBodyLabel="岗位差异字段"
      footer={
        <>
          <button type="button" className="jd-btn jd-btn--secondary" onClick={onDiscard} disabled={busy}>
            放弃本次分析
          </button>
          <button
            type="button"
            className="jd-btn jd-btn--secondary"
            onClick={onAdoptAll}
            disabled={busy}
          >
            全部采纳（非我的修改）
          </button>
          <button
            type="button"
            className="jd-btn jd-btn--primary"
            onClick={onApply}
            disabled={busy || adoptedCount === 0}
            data-loading={busy || undefined}
          >
            应用所选（{adoptedCount} 个字段）
          </button>
        </>
      }
    >
      <p className="text-ink-soft">
        分析结果尚未写入 JD。逐字段选择采纳；标记为「我的修改」的字段默认保留且不会被覆盖。
      </p>
      <label className="mt-3 flex items-center gap-2 text-xs text-ink-soft">
        <input
          type="checkbox"
          checked={showUnchanged}
          onChange={(event) => setShowUnchanged(event.target.checked)}
        />
        显示未变化的字段
      </label>
      <ul className="mt-3 space-y-3 pr-1">
        {visible.map((diff) => (
          <DiffRow key={diff.fieldPath} diff={diff} adopted={adopted.has(diff.fieldPath)} onToggle={onToggle} />
        ))}
      </ul>
    </Dialog>
  );
}

function DiffRow({
  diff,
  adopted,
  onToggle,
}: {
  diff: JdFieldDiff;
  adopted: boolean;
  onToggle: (fieldPath: string, adopt: boolean) => void;
}) {
  const adoptable = !diff.protectedUserEdit && !diff.candidateUnavailable;
  return (
    <li className="rounded-[var(--radius)] border border-hairline p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{JD_FIELD_LABEL[diff.field] ?? diff.field}</span>
        <span className="flex items-center gap-2">
          <span className="jd-m1-badge">{SOURCE_LABEL[diff.currentSource]}</span>
          {!diff.changed ? <span className="jd-m1-badge">无变化</span> : null}
          {diff.candidateUnavailable ? <span className="jd-m1-badge">候选不可用</span> : null}
        </span>
      </div>
      <dl className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-ink-soft">当前值</dt>
          <dd className="mt-0.5 whitespace-pre-wrap">{formatJdValue(diff.currentValue)}</dd>
        </div>
        <div>
          <dt className="text-ink-soft">
            AI 候选值{diff.confidence > 0 ? `（置信度 ${Math.round(diff.confidence * 100)}%）` : ""}
          </dt>
          <dd className="jd-ai-candidate mt-0.5 whitespace-pre-wrap">
            {formatJdValue(diff.candidateValue)}
          </dd>
        </div>
      </dl>
      <div className="mt-2 text-xs">
        {diff.protectedUserEdit ? (
          <span className="text-ink-soft">已保留我的修改（重新分析不会覆盖此字段）</span>
        ) : diff.candidateUnavailable ? (
          <span className="text-ink-soft">AI 未识别该字段，保持当前值。</span>
        ) : (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={adopted}
              disabled={!adoptable}
              onChange={(event) => onToggle(diff.fieldPath, event.target.checked)}
            />
            采纳候选值
          </label>
        )}
      </div>
    </li>
  );
}
