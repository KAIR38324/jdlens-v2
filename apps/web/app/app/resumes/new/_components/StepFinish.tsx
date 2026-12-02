"use client";

import {
  blockingWizardIssues,
  computeCompleteness,
  isCampusFirstStructure,
  validateWizardContent,
} from "@jdlens/domain";
import { getTemplate } from "../../../_lib/templates";
import type { WizardStepProps } from "./step-props";
import { WizardResumePreview } from "./WizardResumePreview";

/**
 * Step 7: 完成 — completeness recap, blocking issues with deep links back
 * to the owning step, and the single creation action. The completion path
 * creates exactly one master Resume (F02-AC06); the button disables itself
 * while the transaction runs so double-clicks cannot double-create.
 */
export function StepFinish({
  draft,
  onCreate,
  creating,
}: WizardStepProps & {
  onCreate: () => void;
  creating: boolean;
}) {
  const content = draft.content;
  const completeness = computeCompleteness(content);
  const issues = validateWizardContent(content);
  const blocking = blockingWizardIssues(content);
  const nonBlocking = issues.filter((issue) => !blocking.includes(issue));
  const template = getTemplate(draft.templateId);
  const missingName = draft.masterResumeName.trim().length === 0;
  const ready = blocking.length === 0 && !missingName;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
        <div className="min-w-0 space-y-6">
          <section aria-label="完成度与摘要" className="rounded-[var(--radius)] border border-hairline bg-surface p-4">
            <h3 className="text-base font-semibold">创建前检查</h3>
            <dl className="mt-3 grid gap-2 text-sm md:grid-cols-2">
              <div>
                <dt className="text-ink-soft">母版名称</dt>
                <dd>{draft.masterResumeName || "（未填写）"}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">完整度</dt>
                <dd>{Math.round(completeness * 100)}%</dd>
              </div>
              <div>
                <dt className="text-ink-soft">结构</dt>
                <dd>{isCampusFirstStructure(content) ? "校招 / 项目优先" : "标准（工作经历优先）"}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">模板 / 纸张</dt>
                <dd>
                  {template?.name ?? draft.templateId} · {draft.paper}
                </dd>
              </div>
              <div>
                <dt className="text-ink-soft">条目统计</dt>
                <dd>
                  工作 {content.work.length} · 项目 {content.projects.length} · 教育{" "}
                  {content.education.length} · 技能 {content.skills.length}
                </dd>
              </div>
            </dl>
          </section>

          {missingName ? (
            <div className="jd-alert" data-tone="danger" role="alert">
              <span className="jd-alert__label">缺少母版名称</span>
              <p className="mt-1 text-sm">请回到第 1 步填写母版名称。</p>
            </div>
          ) : null}

          {blocking.length > 0 ? (
            <section aria-label="必须先解决的问题" className="jd-alert" data-tone="danger" role="alert">
              <span className="jd-alert__label">必须先解决 {blocking.length} 个问题</span>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {blocking.map((issue) => (
                  <li key={`${issue.fieldPath}-${issue.code}`}>{issue.message}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {nonBlocking.length > 0 ? (
            <section aria-label="建议检查" className="jd-alert" data-tone="warning">
              <span className="jd-alert__label">建议检查（不阻止创建）</span>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {nonBlocking.map((issue) => (
                  <li key={`${issue.fieldPath}-${issue.code}`}>{issue.message}</li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
        <WizardResumePreview draft={draft} />
      </div>

      <button
        type="button"
        className="jd-btn jd-btn--primary"
        disabled={!ready || creating}
        data-loading={creating || undefined}
        onClick={onCreate}
      >
        {creating ? "正在创建…" : "创建母版并进入编辑器"}
      </button>
    </div>
  );
}
