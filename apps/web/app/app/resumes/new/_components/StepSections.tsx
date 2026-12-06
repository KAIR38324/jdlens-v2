"use client";

import { useState } from "react";
import { ConfirmDialog } from "../../../_components/ConfirmDialog";
import { isCampusFirstStructure } from "@jdlens/domain";
import { createBlankEntry, EntrySectionEditor } from "./EntrySectionEditor";
import type { WizardStepProps } from "./step-props";

/**
 * Step 2: 工作经历. Supports the explicit 暂无工作经历 declaration
 * (F02-AC04): when declared, the wizard switches to the campus-first
 * structure (projects take priority) and the work section stays empty.
 */
export function StepWork(props: WizardStepProps) {
  const campusFirst = isCampusFirstStructure(props.draft.content);
  const [confirmClear, setConfirmClear] = useState(false);
  const hasWorkFacts = props.draft.content.work.some(({ itemId: _id, ...fields }) =>
    Object.values(fields).some(hasValue),
  );
  const setNoWork = (checked: boolean) => {
    const work = checked ? [] : [createBlankEntry()];
    props.patchContent((content) => ({ ...content, work }));
  };
  return (
    <div className="space-y-4">
      <label className="flex items-start gap-3 rounded-[var(--radius)] border border-hairline bg-surface p-4">
        <input
          type="checkbox"
          className="mt-1"
          checked={campusFirst}
          onChange={(event) => {
            const checked = event.currentTarget.checked;
            if (checked && hasWorkFacts) setConfirmClear(true);
            else setNoWork(checked);
          }}
          aria-describedby="campus-first-note"
        />
        <span>
          <span className="block text-sm font-medium">我暂时没有工作经历</span>
          <span id="campus-first-note" className="mt-1 block text-xs leading-relaxed text-ink-soft">
            勾选后向导切换为校招/项目优先结构：工作经历留空，项目经历将成为主体。
          </span>
        </span>
      </label>
      <ConfirmDialog
        open={confirmClear}
        title="清除已填写的工作经历？"
        body="选择暂无工作经历会清除当前向导中已填写的工作经历。"
        confirmLabel="清除工作经历"
        destructive
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => { setNoWork(true); setConfirmClear(false); }}
      />
      {campusFirst ? (
        <p className="rounded-[var(--radius)] border border-dashed border-hairline px-4 py-6 text-sm text-ink-soft">
          已声明暂无工作经历。下一步请重点填写项目经历。
        </p>
      ) : (
        <EntrySectionEditor
          section="work"
          heading="工作经历"
          titleLabel="公司 / 组织"
          subtitleLabel="职位"
          addLabel="添加工作经历"
          aiAssist
          emptyNote="还没有工作经历。点击「添加工作经历」，或勾选上方「我暂时没有工作经历」。"
          {...props}
        />
      )}
    </div>
  );
}

function hasValue(value: unknown): boolean {
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number") return true;
  if (typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.some(hasValue);
  if (value && typeof value === "object") return Object.values(value).some(hasValue);
  return false;
}

/** Step 3: 项目经历（校招结构下的主体部分）。 */
export function StepProjects(props: WizardStepProps) {
  return (
    <EntrySectionEditor
      section="projects"
      heading="项目经历"
      titleLabel="项目名称"
      subtitleLabel="角色 / 技术栈"
      addLabel="添加项目"
      aiAssist
      {...props}
    />
  );
}

/** Step 4: 教育经历（至少一条，必填校验在领域层）。 */
export function StepEducation(props: WizardStepProps) {
  return (
    <EntrySectionEditor
      section="education"
      heading="教育经历"
      titleLabel="学校"
      subtitleLabel="专业 / 学位"
      addLabel="添加教育经历"
      {...props}
    />
  );
}

/** Step 5: 技能（重复技能有字段级提示）。 */
export function StepSkills(props: WizardStepProps) {
  return (
    <EntrySectionEditor
      section="skills"
      heading="技能"
      titleLabel="技能或技能组"
      subtitleLabel="熟练程度（可选）"
      addLabel="添加技能"
      showDates={false}
      {...props}
    />
  );
}
