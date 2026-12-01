"use client";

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
  return (
    <div className="space-y-4">
      <label className="flex items-start gap-3 rounded-[var(--radius)] border border-hairline bg-surface p-4">
        <input
          type="checkbox"
          className="mt-1"
          checked={campusFirst}
          onChange={(event) => {
            const work = event.currentTarget.checked ? [] : [createBlankEntry()];
            props.patchContent((content) => ({ ...content, work }));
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
