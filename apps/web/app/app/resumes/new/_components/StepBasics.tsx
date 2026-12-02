"use client";

import { Field, inputClassName } from "../../../_components/Field";
import { TEMPLATES, atsRiskNotice, isLegacyTemplateId, resolveTemplateId, templateMetaLine } from "../../../_lib/templates";
import { issueAt, type WizardStepProps } from "./step-props";
import { WizardResumePreview } from "./WizardResumePreview";

/**
 * Step 1: 目标与基本信息 — resume identity (draft-level fields), target
 * roles, contact basics and the summary (with optional AI assist).
 */
export function StepBasics({ draft, issues, patchContent, patchDraft, requestAssist }: WizardStepProps) {
  const basics = draft.content.basics;
  const selectedTemplate = isLegacyTemplateId(draft.templateId)
    ? resolveTemplateId(draft.templateId)
    : draft.templateId;
  const patchBasics = (patch: Partial<typeof basics>) =>
    patchContent((content) => ({ ...content, basics: { ...content.basics, ...patch } }));

  return (
    <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
      <section aria-label="母版与目标" className="min-w-0 space-y-4">
        <h3 className="text-base font-semibold">母版与目标</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label="母版名称"
            required
            description="只给自己看，例如「2026 校招母版」。"
          >
            {(props) => (
              <input
                {...props}
                className={inputClassName}
                value={draft.masterResumeName}
                onChange={(event) =>
                  patchDraft((d) => ({ ...d, masterResumeName: event.target.value }))
                }
              />
            )}
          </Field>
          <Field label="简历语言">
            {(props) => (
              <select
                {...props}
                className={inputClassName}
                value={draft.language}
                onChange={(event) =>
                  patchDraft((d) => ({ ...d, language: event.target.value as typeof d.language }))
                }
              >
                <option value="zh-CN">中文（zh-CN）</option>
                <option value="en-US">English (en-US)</option>
                <option value="mixed">中英混合</option>
              </select>
            )}
          </Field>
          <Field label="目标岗位" description="多个岗位用逗号分隔，可留空。">
            {(props) => (
              <input
                {...props}
                className={inputClassName}
                value={(draft.content.targetRoles ?? []).join("，")}
                onChange={(event) =>
                  patchContent((content) => ({
                    ...content,
                    targetRoles: event.target.value
                      .split(/[，,]/)
                      .map((role) => role.trim())
                      .filter(Boolean) as typeof content.targetRoles,
                  }))
                }
              />
            )}
          </Field>
          <Field label="纸张">
            {(props) => (
              <select
                {...props}
                className={inputClassName}
                value={draft.paper}
                onChange={(event) =>
                  patchDraft((d) => ({ ...d, paper: event.target.value as typeof d.paper }))
                }
              >
                <option value="A4">A4</option>
                <option value="Letter">Letter</option>
              </select>
            )}
          </Field>
        </div>

        <fieldset className="min-w-0 space-y-2">
          <legend className="text-sm font-medium">初始模板（创建后可随时更换，不影响正文）</legend>
          <div className="grid max-h-80 gap-3 overflow-y-auto overscroll-contain p-1 sm:grid-cols-2">
            {TEMPLATES.map((template) => (
              <label
                key={template.id}
                className="flex cursor-pointer items-start gap-3 rounded-[var(--radius)] border border-hairline bg-surface p-3 has-checked:border-accent has-checked:bg-accent/5 focus-within:ring-2 focus-within:ring-accent"
              >
                <input
                  type="radio"
                  name="wizard-template"
                  value={template.id}
                  checked={selectedTemplate === template.id}
                  onChange={() => patchDraft((d) => ({ ...d, templateId: template.id }))}
                  className="mt-1"
                />
                <span>
                  <span className="block text-sm font-semibold">{template.name}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-ink-soft">
                    {template.fitNote}
                  </span>
                  <span className="mt-1 block font-mono text-[10px] tracking-wider text-ink-soft">
                    {templateMetaLine(template)}
                  </span>
                  {atsRiskNotice(template) ? (
                    <span className="mt-1 block text-[11px] leading-relaxed text-[var(--warning)]">
                      {atsRiskNotice(template)}
                    </span>
                  ) : null}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <WizardResumePreview draft={draft} className="xl:sticky xl:top-6 xl:col-start-2 xl:row-span-2 xl:row-start-1" />

      <section aria-label="基本信息" className="min-w-0 space-y-4 xl:col-start-1">
        <h3 className="text-base font-semibold">基本信息</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="姓名" required error={issueAt(issues, "/basics/fullName")}>
            {(props) => (
              <input
                {...props}
                className={inputClassName}
                value={basics.fullName}
                onChange={(event) => patchBasics({ fullName: event.target.value })}
              />
            )}
          </Field>
          <Field label="头衔 / 一句话定位">
            {(props) => (
              <input
                {...props}
                className={inputClassName}
                value={basics.headline ?? ""}
                onChange={(event) => patchBasics({ headline: event.target.value })}
              />
            )}
          </Field>
          <Field label="邮箱">
            {(props) => (
              <input
                {...props}
                type="email"
                className={inputClassName}
                value={basics.email ?? ""}
                onChange={(event) => patchBasics({ email: event.target.value || null })}
              />
            )}
          </Field>
          <Field label="电话">
            {(props) => (
              <input
                {...props}
                type="tel"
                className={inputClassName}
                value={basics.phone ?? ""}
                onChange={(event) => patchBasics({ phone: event.target.value })}
              />
            )}
          </Field>
          <Field label="所在城市">
            {(props) => (
              <input
                {...props}
                className={inputClassName}
                value={basics.location ?? ""}
                onChange={(event) => patchBasics({ location: event.target.value })}
              />
            )}
          </Field>
        </div>
        <Field label="个人总结" description="3-5 句，写清方向、年限与代表性事实。">
          {(props) => (
            <textarea
              {...props}
              className={`${inputClassName} min-h-28`}
              value={basics.summary}
              onChange={(event) => patchBasics({ summary: event.target.value })}
            />
          )}
        </Field>
        <p>
          <button
            type="button"
            className="jd-btn jd-btn--secondary"
            onClick={() =>
              requestAssist({
                fieldPath: "/basics/summary",
                currentValue: basics.summary,
                contextLabel: "个人总结",
                itemId: null,
                onAccept: (text) => patchBasics({ summary: text }),
              })
            }
          >
            让 AI 给出候选
          </button>
        </p>
      </section>
    </div>
  );
}
