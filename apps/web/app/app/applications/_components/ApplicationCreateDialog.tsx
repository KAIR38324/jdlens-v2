"use client";

/**
 * F10 新增投递对话框：公司 + 职位必填，其余可选；可关联 JD（支持 ?fromJd=
 * 预选）与简历变体（关联时生成 linkedAssetSnapshots）；初始状态与投递时间
 * 可指定。提交走 createApplication + createApplicationWithEvent（单事务）。
 */
import { useEffect, useRef, useState } from "react";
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

  // 打开时重置；fromJd 预选在打开瞬间生效。
  useEffect(() => {
    if (!open) { initialized.current = false; return; }
    if (initialized.current) return;
    initialized.current = true;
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
    const nextErrors: typeof errors = {};
    if (!company.trim()) nextErrors.company = "请填写公司";
    if (!position.trim()) nextErrors.position = "请填写职位";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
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
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      title="新增投递"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="jd-btn jd-btn--secondary" onClick={() => onClose()} disabled={busy}>
            取消
          </button>
          <button
            type="button"
            className="jd-btn jd-btn--primary"
            data-loading={busy || undefined}
            disabled={busy}
            onClick={() => void submit()}
          >
            创建投递
          </button>
        </>
      }
    >
      <div className="jd-application-create-dialog space-y-3">
        {saveError && <p role="alert" className="text-sm text-[var(--danger)]">{saveError}</p>}
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="公司" required error={errors.company}>
            {(props) => (
              <input {...props} type="text" className={inputClassName} value={company} onChange={(event) => setCompany(event.target.value)} />
            )}
          </Field>
          <Field label="职位" required error={errors.position}>
            {(props) => (
              <input {...props} type="text" className={inputClassName} value={position} onChange={(event) => setPosition(event.target.value)} />
            )}
          </Field>
          <Field label="关联 JD" description="选择后公司/职位自动预填">
            {(props) => (
              <select {...props} className={inputClassName} value={jdId} onChange={(event) => pickJd(event.target.value)}>
                <option value="">不关联</option>
                {jds.filter(jd => jd.meta.archivedAt === null).map((jd) => (
                  <option key={jd.meta.id} value={jd.meta.id}>
                    {jd.title} @ {jd.company}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="使用简历变体">
            {(props) => (
              <select {...props} className={inputClassName} value={variantId} onChange={(event) => { setVariantId(event.target.value); if (event.target.value) setCustomId(""); }}>
                <option value="">不关联</option>
                {variants.filter(variant => variant.meta.archivedAt === null).map((variant) => (
                  <option key={variant.meta.id} value={variant.meta.id}>
                    {variant.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="使用自定义简历" description="与简历变体互斥，投递保留独立内容快照">
            {(props) => <select {...props} className={inputClassName} value={customId} onChange={event => { setCustomId(event.target.value); if (event.target.value) setVariantId(""); }}><option value="">不关联</option>{customs.filter(resume => resume.meta.archivedAt === null).map(resume => <option key={resume.meta.id} value={resume.meta.id}>{resume.name}{resume.direction ? ` · ${resume.direction.role}` : ""}</option>)}</select>}
          </Field>
          <Field label="初始状态">
            {(props) => (
              <select {...props} className={inputClassName} value={status} onChange={(event) => setStatus(event.target.value as ApplicationStatus)}>
                {APPLICATION_STATUSES.filter((item) => item !== "unknown").map((item) => (
                  <option key={item} value={item}>
                    {APPLICATION_STATUS_LABELS[item]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="投递日期">
            {(props) => (
              <input {...props} type="date" className={inputClassName} value={appliedAt} onChange={(event) => setAppliedAt(event.target.value)} />
            )}
          </Field>
          <Field label="来源">
            {(props) => (
              <input {...props} type="text" placeholder="如：BOSS直聘 / 内推" className={inputClassName} value={source} onChange={(event) => setSource(event.target.value)} />
            )}
          </Field>
          <Field label="优先级">
            {(props) => (
              <select {...props} className={inputClassName} value={priority} onChange={(event) => setPriority(event.target.value as typeof priority)}>
                {(Object.keys(PRIORITY_LABELS) as (keyof typeof PRIORITY_LABELS)[]).map((item) => (
                  <option key={item} value={item}>
                    {PRIORITY_LABELS[item]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="地点">
            {(props) => (
              <input {...props} type="text" className={inputClassName} value={location} onChange={(event) => setLocation(event.target.value)} />
            )}
          </Field>
          <Field label="链接">
            {(props) => (
              <input {...props} type="url" className={inputClassName} value={url} onChange={(event) => setUrl(event.target.value)} />
            )}
          </Field>
        </div>
        <Field label="标签" description="逗号分隔">
          {(props) => (
            <input {...props} type="text" className={inputClassName} value={tags} onChange={(event) => setTags(event.target.value)} />
          )}
        </Field>
        <Field label="备注">
          {(props) => (
            <textarea {...props} rows={2} className={inputClassName} value={notes} onChange={(event) => setNotes(event.target.value)} />
          )}
        </Field>
      </div>
    </Dialog>
  );
}
