"use client";

import type { ReactNode } from "react";
import { WorkIcon, type WorkIconName } from "./WorkIcon";
import { SelectionMark } from "./SelectionMark";
import { DeskIllustration, type IllustrationName } from "../../_ui/DeskIllustration";

export function CollectionHeader({ title, detail, back, children }: {
  title: string;
  detail?: ReactNode;
  back?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="jd-collection-header">
      <div className="jd-collection-heading">
        {back}
        <div>
          <h1>{title}</h1>
          {detail ? <div className="jd-collection-header__detail">{detail}</div> : null}
        </div>
      </div>
      {children ? <div className="jd-collection-header__actions">{children}</div> : null}
    </header>
  );
}

export function CollectionSearch({ label, placeholder, value, onChange }: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="jd-collection-search">
      <WorkIcon name="search" />
      <input type="search" aria-label={label} placeholder={placeholder} value={value}
        onChange={event => onChange(event.target.value)} />
    </label>
  );
}

const scenes: Partial<Record<WorkIconName, IllustrationName>> = {
  document: "resume", job: "job", applications: "applications", interview: "interview", match: "match",
  search: "search", filter: "search", archive: "backup", folder: "backup",
};

export function CollectionEmpty({ icon, title, detail, children }: {
  icon: WorkIconName;
  title: string;
  detail?: string;
  children?: ReactNode;
}) {
  const illustration = scenes[icon];
  return (
    <div className="jd-collection-empty" data-scene={illustration}>
      {illustration ? <DeskIllustration name={illustration} /> :
        <span className="jd-collection-empty__icon"><WorkIcon name={icon} /></span>}
      <div className="jd-collection-empty__copy">
        <h2>{title}</h2>
        {detail ? <p>{detail}</p> : null}
        {children ? <div className="jd-collection-empty__actions">{children}</div> : null}
      </div>
    </div>
  );
}

export function CollectionTabs<Value extends string>({ label, options, active, onChange, panelId }: {
  label: string;
  options: readonly { value: Value; label: string; icon: WorkIconName }[];
  active: Value;
  onChange: (value: Value) => void;
  panelId: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="jd-collection-segments">
      {options.map((option, index) => (
        <button key={option.value} id={`${panelId}-${option.value}`} type="button" role="tab"
          className="jd-collection-segment" aria-selected={option.value === active} aria-controls={panelId}
          tabIndex={option.value === active ? 0 : -1}
          onClick={() => onChange(option.value)}
          onKeyDown={event => {
            const targets: Readonly<Record<string, number>> = {
              Home: 0, End: options.length - 1,
              ArrowLeft: (index + options.length - 1) % options.length,
              ArrowRight: (index + 1) % options.length,
            };
            const target = targets[event.key];
            if (typeof target !== "number") return;
            event.preventDefault();
            onChange(options[target]!.value);
            event.currentTarget.parentElement?.querySelectorAll("button").item(target)?.focus();
          }}>
          <SelectionMark active={option.value === active} panelId={panelId} />
          <WorkIcon name={option.icon} />
          {option.label}
        </button>
      ))}
    </div>
  );
}
