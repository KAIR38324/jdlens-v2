"use client";

/**
 * F10 新增投递对话框：公司 + 职位必填，其余可选；可关联 JD（支持 ?fromJd=
 * 预选）与简历变体（关联时生成 linkedAssetSnapshots）；初始状态与投递时间
 * 可指定。提交走 createApplication + createApplicationWithEvent（单事务）。
 */
import { ObjectMark } from "../../../_ui/Elements";
import { WorkIcon } from "../../_components/WorkIcon";
import { DateField } from "../../_components/fields/DateField";
import { SelectField } from "../../_components/fields/SelectField";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import type { JD, ResumeVariant } from "@jdlens/contract-client/generated";
import type { CustomResume } from "@jdlens/contract-client/generated/current";
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUSES,
  type ApplicationStatus,
  type CreateApplicationInput,
} from "@jdlens/domain";
import { Dialog } from "../../_components/Dialog";
import { Field, inputClassName } from "../../_components/Field";
import { PRIORITY_LABELS } from "../_lib/view-config";

export function ApplicationCreateDialog({
  open,
  jds,
  variants,
  customs = [],
  prefillJdId,
  prefillVariantId = null,
  prefillError = null,
  onClose,
  onSubmit,
}: {
  open: boolean;
  jds: readonly JD[];
  variants: readonly ResumeVariant[];
  customs?: readonly CustomResume[];
  /** ?fromJd=<id> 入口带来的预选 JD。 */
  prefillJdId: string | null;
  prefillVariantId?: string | null;
  prefillError?: string | null;
  onClose: (created?: boolean) => void;
  /** 返回新建投递 id；失败返回 null（对话框保持打开）。 */
  onSubmit: (input: CreateApplicationInput, customId?: string) => Promise<string | null>;
}) {
  const assetNote = useId();
  const [company, setCompany] = useState("");
  const [position, setPosition] = useState("");
  const [location, setLocation] = useState("");
  const [source, setSource] = useState("");
  const [url, setUrl] = useState("");
  const [jdId, setJdId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [customId, setCustomId] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [status, setStatus] = useState<ApplicationStatus>("saved");
  const [appliedAt, setAppliedAt] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "unknown">("unknown");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ company?: string; position?: string }>({});
  const initialized = useRef(false);
  const submitting = useRef(false);
  const form = useRef<HTMLDivElement>(null);
  const [initial, setInitial] = useState({ company: "", position: "", jdId: "", variantId: "" });
  const [discard, setDiscard] = useState(false);
  const changed = company !== initial.company || position !== initial.position || jdId !== initial.jdId ||
    variantId !== initial.variantId || !!(location || source || url || customId || notes || tags || appliedAt) ||
    status !== "saved" || priority !== "unknown";

  function requestClose() {
    if (submitting.current) return;
    if (changed) setDiscard(true);
    else onClose();
  }

  // 打开时重置；fromJd 预选在打开瞬间生效。
  useLayoutEffect(() => {
    if (!open) { initialized.current = false; return; }
    if (initialized.current) return;
    initialized.current = true;
    setDiscard(false);
    setCompany("");
    setPosition("");
    setLocation("");
    setSource("");
    setUrl("");
    setVariantId("");
    setCustomId(""); setSaveError(null);
    setStatus("saved");
    setAppliedAt("");
    setPriority("unknown");
    setNotes("");
    setTags("");
    setErrors({});
    const jd = prefillJdId ? jds.find((item) => item.meta.id === prefillJdId && item.meta.archivedAt === null) : undefined;
    const variant = jd && prefillVariantId ? variants.find(item => item.meta.id === prefillVariantId && item.meta.archivedAt === null && item.targetJdId === jd.meta.id) : undefined;
    setJdId(jd?.meta.id ?? "");
    setVariantId(variant?.meta.id ?? "");
    setInitial({ company: jd?.company ?? "", position: jd?.title ?? "", jdId: jd?.meta.id ?? "", variantId: variant?.meta.id ?? "" });
    if (prefillError || (prefillJdId && !jd) || (prefillVariantId && !variant)) setSaveError(prefillError ?? "来源已删除、归档或不匹配，请重新选择关联资料。");
    if (jd) {
      setCompany(jd.company);
      setPosition(jd.title);
    }
  }, [open, prefillJdId, prefillVariantId, prefillError, jds, variants]);

  const pickJd = (id: string) => {
    setJdId(id);
    if (variantId && variants.find(item => item.meta.id === variantId)?.targetJdId !== id) setVariantId("");
    const jd = jds.find((item) => item.meta.id === id);
    if (jd) {
      // 从 JD 创建：公司/职位随选择预填，仍可修改。
      if (!company) setCompany(jd.company);
      if (!position) setPosition(jd.title);
    }
  };

  const submit = async () => {
    if (submitting.current || discard) return;
    const nextErrors: typeof errors = {};
    if (!company.trim()) nextErrors.company = "请填写公司";
    if (!position.trim()) nextErrors.position = "请填写职位";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    submitting.current = true;
    setBusy(true);
    setSaveError(null);
    try {
      const jd = jds.find((item) => item.meta.id === jdId);
      const variant = variants.find((item) => item.meta.id === variantId);
      const id = await onSubmit({
        company: company.trim(),
        position: position.trim(),
        location: location.trim() || null,
        source: source.trim() || null,
        url: url.trim() || null,
        jdId: jd?.meta.id ?? null,
        jdTitle: jd?.title,
        jdCompany: jd?.company ?? null,
        resumeVariantId: variant?.meta.id ?? null,
        resumeVariantTitle: variant?.name,
        notes,
        tags: tags.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean),
        priority,
        status,
        appliedAt: appliedAt ? `${appliedAt}T09:00:00.000Z` : null,
      }, customId || undefined);
      if (id !== null) onClose(true);
      else setSaveError("投递保存未完成，请重试");
    } catch (error) {
      const message = error instanceof Error ? error.message : "投递保存失败，请重试";
      if (message.startsWith("关联 JD 已")) { setJdId(""); setVariantId(""); }
      else if (message.startsWith("关联定向简历已")) setVariantId("");
      setSaveError(message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <>
    <Dialog
      open={open}
      title="新增投递"
      mark={<ObjectMark key={Array.from(company.trim())[0] || "new"} {...(company.trim() ? { label: company } : { icon: "applications" as const })} />}
      onClose={requestClose}
      dismissible={!busy}
      scrollBodyLabel="投递信息"
      footer={
        <>
          <span className="jd-create-command"><kbd>Ctrl</kbd><kbd>Enter</kbd> 快速创建</span>
          <button type="button" className="jd-btn jd-btn--secondary" onClick={requestClose} disabled={busy}>
            取消
          </button>
          <button
            type="button"
            className="jd-btn jd-btn--primary"
            data-loading={busy || undefined}
            aria-keyshortcuts="Control+Enter Meta+Enter"
            disabled={busy}
            onClick={() => void submit()}
          >
            <WorkIcon name="check" size={17} />创建投递
          </button>
        </>
      }
    >
      <div className="jd-application-create-dialog" ref={form} onKeyDown={event => {
        if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey) || event.nativeEvent.isComposing) return;
        event.preventDefault();
        if (!event.repeat) void submit();
      }}>
        {saveError && <p role="alert" className="text-sm text-[var(--danger)]">{saveError}</p>}
        <section className="jd-create-block jd-create-job" aria-label="岗位">
          <Field label="公司" required error={errors.company}>
            {(props) => (
              <input {...props} type="text" className={inputClassName} placeholder="公司名称" value={company} onChange={(event) => setCompany(event.target.value)} />
            )}
          </Field>
          <Field label="职位" required error={errors.position}>
            {(props) => (
              <input {...props} type="text" className={inputClassName} placeholder="职位名称" value={position} onChange={(event) => setPosition(event.target.value)} />
            )}
          </Field>
          <Field label="关联 JD" description="选择后自动填入公司和职位">
            {(props) => (
              <SelectField emptyHint="JD 库中暂无可关联的岗位" {...props} className={inputClassName} value={jdId} onChange={(event) => pickJd(event.target.value)}>
                <option value="">不关联</option>
                {jds.filter(jd => jd.meta.archivedAt === null).map((jd) => (
                  <option key={jd.meta.id} value={jd.meta.id}>
                    {jd.title} @ {jd.company}
                  </option>
                ))}
              </SelectField>
            )}
          </Field>
        </section>
        <section className="jd-create-block jd-create-assets" aria-label="使用的简历">
          <Field label="使用简历变体">
            {(props) => (
              <SelectField emptyHint="还没有可用的简历变体" {...props} aria-describedby={assetNote} className={inputClassName} value={variantId} onChange={(event) => { setVariantId(event.target.value); if (event.target.value) setCustomId(""); }}>
                <option value="">不关联</option>
                {variants.filter(variant => variant.meta.archivedAt === null).map((variant) => (
                  <option key={variant.meta.id} value={variant.meta.id}>
                    {variant.name}
                  </option>
                ))}
              </SelectField>
            )}
          </Field>
          <Field label="使用自定义简历">
            {(props) => <SelectField emptyHint="还没有可用的自定义简历" {...props} aria-describedby={assetNote} className={inputClassName} value={customId} onChange={event => { setCustomId(event.target.value); if (event.target.value) setVariantId(""); }}><option value="">不关联</option>{customs.filter(resume => resume.meta.archivedAt === null).map(resume => <option key={resume.meta.id} value={resume.meta.id}>{resume.name}{resume.direction ? ` · ${resume.direction.role}` : ""}</option>)}</SelectField>}
          </Field>
          <p id={assetNote}><WorkIcon name="paper" size={15} />简历变体与自定义简历二选一，投递时保留独立内容快照。</p>
        </section>
        <div className="jd-create-track">
          <Field label="初始状态">
            {(props) => (
              <SelectField data-status={status} {...props} className={inputClassName} value={status} onChange={(event) => setStatus(event.target.value as ApplicationStatus)}>
                {APPLICATION_STATUSES.filter((item) => item !== "unknown").map((item) => (
                  <option key={item} value={item}>
                    {APPLICATION_STATUS_LABELS[item]}
                  </option>
                ))}
              </SelectField>
            )}
          </Field>
          <Field label="优先级">
            {(props) => (
              <SelectField {...props} className={inputClassName} value={priority} onChange={(event) => setPriority(event.target.value as typeof priority)}>
                {(Object.keys(PRIORITY_LABELS) as (keyof typeof PRIORITY_LABELS)[]).map((item) => (
                  <option key={item} value={item}>
                    {PRIORITY_LABELS[item]}
                  </option>
                ))}
              </SelectField>
            )}
          </Field>
          <Field label="投递日期">
            {(props) => (
              <DateField {...props} className={inputClassName} value={appliedAt} onChange={(event) => setAppliedAt(event.target.value)} />
            )}
          </Field>
          <Field label="来源">
            {(props) => (
              <input {...props} type="text" placeholder="如：BOSS直聘 / 内推" className={inputClassName} value={source} onChange={(event) => setSource(event.target.value)} />
            )}
          </Field>
          <Field label="地点">
            {(props) => (
              <input {...props} type="text" className={inputClassName} placeholder="城市或远程" value={location} onChange={(event) => setLocation(event.target.value)} />
            )}
          </Field>
          <Field label="标签">
          {(props) => (
            <input {...props} type="text" className={inputClassName} placeholder="用逗号分隔" value={tags} onChange={(event) => setTags(event.target.value)} />
          )}
        </Field>
          <Field label="链接">
            {(props) => (
              <input {...props} type="url" className={inputClassName} placeholder="https://" value={url} onChange={(event) => setUrl(event.target.value)} />
            )}
          </Field>
          <Field label="备注">
          {(props) => (
            <textarea {...props} rows={2} className={inputClassName} placeholder="记录招聘进展或联系要点" value={notes} onChange={(event) => setNotes(event.target.value)} />
          )}
        </Field>
        </div>
      </div>
    </Dialog>
    <ConfirmDialog open={open && discard} title="放弃这次投递？"
      body="这条投递还没有创建，关闭后将丢失已填写的内容。"
      cancelLabel="继续编辑" confirmLabel="放弃并关闭" destructive
      onCancel={() => setDiscard(false)} onConfirm={() => { setDiscard(false); onClose(); }} />
    </>
  );
}
