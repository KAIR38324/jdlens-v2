"use client";

import { Field, inputClassName } from "../../../_components/Field";
import { EntrySectionEditor } from "./EntrySectionEditor";
import type { WizardStepProps } from "./step-props";

type CustomSection = NonNullable<
  import("@jdlens/contract-client/generated").ResumeContent["customSections"]
>[number];

/**
 * Step 6: 其他 — certifications / awards / languages / custom sections.
 * All optional; everything here maps straight into ResumeContent.
 */
export function StepExtra(props: WizardStepProps) {
  const { draft, patchContent } = props;
  const customSections = draft.content.customSections ?? [];

  const setCustomSections = (next: CustomSection[]) =>
    patchContent((content) => ({ ...content, customSections: next }));

  return (
    <div className="space-y-10">
      <EntrySectionEditor
        section="certifications"
        heading="证书"
        titleLabel="证书名称"
        subtitleLabel="颁发机构（可选）"
        addLabel="添加证书"
        showDates={false}
        {...props}
      />
      <EntrySectionEditor
        section="awards"
        heading="获奖"
        titleLabel="奖项名称"
        subtitleLabel="颁发方 / 级别（可选）"
        addLabel="添加获奖"
        showDates={false}
        {...props}
      />
      <EntrySectionEditor
        section="languages"
        heading="语言"
        titleLabel="语言"
        subtitleLabel="水平（可选）"
        addLabel="添加语言"
        showDates={false}
        {...props}
      />

      <section aria-label="自定义小节" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-base font-semibold">自定义小节</h3>
          <button
            type="button"
            className="jd-btn jd-btn--secondary"
            onClick={() =>
              setCustomSections([
                ...customSections,
                { sectionId: crypto.randomUUID(), title: "", items: [] },
              ])
            }
          >
            添加自定义小节
          </button>
        </div>
        {customSections.length === 0 ? (
          <p className="rounded-[var(--radius)] border border-dashed border-hairline px-4 py-6 text-sm text-ink-soft">
            没有自定义小节。志愿服务、出版物等都可以放在这里。
          </p>
        ) : null}
        {customSections.map((section, sectionIndex) => (
          <fieldset
            key={section.sectionId}
            className="space-y-3 rounded-[var(--radius)] border border-hairline bg-surface p-4"
          >
            <legend className="sr-only">自定义小节 {sectionIndex + 1}</legend>
            <div className="flex items-center gap-3">
              <Field label={`小节 ${sectionIndex + 1} 标题`}>
                {(fieldProps) => (
                  <input
                    {...fieldProps}
                    className={inputClassName}
                    value={section.title}
                    onChange={(event) =>
                      setCustomSections(
                        customSections.map((s, i) =>
                          i === sectionIndex ? { ...s, title: event.target.value } : s,
                        ),
                      )
                    }
                  />
                )}
              </Field>
              <button
                type="button"
                className="jd-btn jd-btn--secondary mt-5 shrink-0 px-2 py-1 text-xs"
                onClick={() => setCustomSections(customSections.filter((_, i) => i !== sectionIndex))}
              >
                删除小节
              </button>
            </div>
            {section.items.map((item, itemIndex) => (
              <div key={item.itemId} className="flex items-start gap-2">
                <Field label={`条目 ${itemIndex + 1}`}>
                  {(fieldProps) => (
                    <textarea
                      {...fieldProps}
                      className={`${inputClassName} min-h-16`}
                      value={[item.title, ...item.bullets].filter(Boolean).join("\n")}
                      onChange={(event) => {
                        const lines = event.target.value.split("\n");
                        const [title = "", ...bullets] = lines;
                        setCustomSections(
                          customSections.map((s, i) =>
                            i === sectionIndex
                              ? {
                                  ...s,
                                  items: s.items.map((it, j) =>
                                    j === itemIndex
                                      ? { ...it, title, bullets: bullets.filter((b) => b.trim()) }
                                      : it,
                                  ),
                                }
                              : s,
                          ),
                        );
                      }}
                    />
                  )}
                </Field>
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary mt-5 shrink-0 px-2 py-1 text-xs"
                  aria-label={`删除小节 ${sectionIndex + 1} 的条目 ${itemIndex + 1}`}
                  onClick={() =>
                    setCustomSections(
                      customSections.map((s, i) =>
                        i === sectionIndex
                          ? { ...s, items: s.items.filter((_, j) => j !== itemIndex) }
                          : s,
                      ),
                    )
                  }
                >
                  删除
                </button>
              </div>
            ))}
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() =>
                setCustomSections(
                  customSections.map((s, i) =>
                    i === sectionIndex
                      ? {
                          ...s,
                          items: [
                            ...s.items,
                            { itemId: crypto.randomUUID(), title: "", bullets: [] },
                          ],
                        }
                      : s,
                  ),
                )
              }
            >
              添加条目
            </button>
          </fieldset>
        ))}
      </section>
    </div>
  );
}
