"use client";

import type { ResumeAssetData } from "../../../_lib/resume-asset";
import { createSetHiddenCommand } from "@jdlens/domain";

import { isDesktopMode } from "../../../../_lib/desktop-bridge";
import { contactWebUrl } from "../../../../_lib/render/contact-url";
import { inputClassName, Field } from "../../../../_components/Field";
import { DraftField } from "./DraftField";
import type { EditorActions } from "./EntryListEditor";

/** Basics module: identity, contact, summary and links. */
export function BasicsEditor({ draft, actions }: { draft: ResumeAssetData; actions: EditorActions }) {
  const { editField, commitField, runCommand } = actions;
  const basics = draft.content.basics;
  const summaryHidden = draft.presentation.hiddenSections.includes("summary");
  const path = (field: string) => `/content/basics/${field}`;
  const links = basics.links ?? [];
  const desktop = isDesktopMode();

  return (
    <section aria-label="基本信息" className="space-y-4">
      <h2 className="text-base font-semibold">基本信息</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <DraftField label="姓名" required path={path("fullName")} value={basics.fullName} onEdit={editField} onCommit={commitField} />
        <DraftField label="头衔 / 一句话定位" path={path("headline")} value={basics.headline ?? ""} onEdit={editField} onCommit={commitField} />
        <DraftField label="邮箱" path={path("email")} value={basics.email ?? ""} onEdit={editField} onCommit={commitField} />
        <DraftField label="电话" path={path("phone")} value={basics.phone ?? ""} onEdit={editField} onCommit={commitField} />
        <DraftField label="所在城市" path={path("location")} value={basics.location ?? ""} onEdit={editField} onCommit={commitField} />
      </div>
      <div className="space-y-1">
        <DraftField label="个人总结" description={summaryHidden ? "已从纸面和 PDF 隐藏，可继续编辑。" : undefined} path={path("summary")} value={basics.summary} multiline onEdit={editField} onCommit={commitField} />
        <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
          aria-label={`${summaryHidden ? "恢复显示" : "隐藏"}「个人总结」模块`}
          onClick={() => runCommand(createSetHiddenCommand("summary", !summaryHidden, summaryHidden ? "恢复个人总结" : "隐藏个人总结"))}>
          {summaryHidden ? "在纸面显示" : "从纸面隐藏"}
        </button>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">链接（主页、作品、GitHub…）</legend>
        {links.map((link, index) => {
          const href = contactWebUrl(link.url);
          // Keep the editor action within the desktop shell's external-link limits.
          const canOpen = href && (!desktop || (href.startsWith("https://") && href.length <= 2048));
          return (
            <div key={index} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-2 rounded-[var(--radius)] border border-hairline p-3">
              <Field label={`链接 ${index + 1} 名称`}>
                {(props) => (
                  <input
                    {...props}
                    className={inputClassName}
                    value={link.label}
                    onChange={(event) =>
                      editField(
                        path("links"),
                        links.map((l, i) => (i === index ? { ...l, label: event.target.value } : l)),
                      )
                    }
                    onBlur={(event) =>
                      commitField(
                        path("links"),
                        links,
                        links.map((l, i) => (i === index ? { ...l, label: event.target.value } : l)),
                      )
                    }
                  />
                )}
              </Field>
              <Field label="URL">
                {(props) => (
                  <input
                    {...props}
                    data-editor-path={path(`links/${index}/url`)}
                    type="url"
                    className={inputClassName}
                    value={link.url}
                    onChange={(event) =>
                      editField(
                        path("links"),
                        links.map((l, i) => (i === index ? { ...l, url: event.target.value } : l)),
                      )
                    }
                    onBlur={(event) =>
                      commitField(
                        path("links"),
                        links,
                        links.map((l, i) => (i === index ? { ...l, url: event.target.value } : l)),
                      )
                    }
                  />
                )}
              </Field>
              <div className="col-span-full flex flex-wrap items-center justify-end gap-2">
                {canOpen ? (
                  <a href={href} target="_blank" rel="noopener noreferrer"
                    className="jd-btn jd-btn--secondary min-h-11 px-3 text-xs"
                    aria-label={`打开链接 ${index + 1}（${desktop ? "系统浏览器" : "新标签页"}）`}>
                    打开链接
                  </a>
                ) : link.url ? (
                  <p className="mr-auto text-xs text-ink-soft">
                    {href ? "可在下载的 PDF 中打开此链接。" : "填写完整的 HTTP 或 HTTPS 网址，即可在 PDF 中点击打开。"}
                  </p>
                ) : null}
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary min-h-11 shrink-0 px-3 text-xs"
                  aria-label={`删除链接 ${index + 1}`}
                  onClick={() => {
                    const next = links.filter((_, i) => i !== index);
                    editField(path("links"), next);
                    commitField(path("links"), links, next);
                  }}
                >
                  删除
                </button>
              </div>
            </div>
          );
        })}
        <button
          type="button"
          className="jd-btn jd-btn--secondary"
          onClick={() => {
            const next = [...links, { label: "", url: "" }];
            editField(path("links"), next);
            commitField(path("links"), links, next);
          }}
        >
          添加链接
        </button>
      </fieldset>
    </section>
  );
}
