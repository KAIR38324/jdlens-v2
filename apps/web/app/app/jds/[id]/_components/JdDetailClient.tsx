"use client";

import { PageSkeleton } from "../../../_components/PageSkeleton";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import type { JD, JdFieldEvidence, SalaryRange } from "@jdlens/contract-client/generated";
import type { ProviderInvocation } from "@jdlens/contract-client/generated";
import {
  applyJdAnalysis,
  buildDependencyGraph,
  buildExperienceYearsRange,
  diffJdAnalysis,
  planDeletion,
  fieldSource,
  replaceFieldEvidence,
  userEditedEvidence,
} from "@jdlens/domain";
import type { BusinessGateway, EntityCollectionKey } from "@jdlens/local-data";
import type { ContractClient } from "@jdlens/contract-client";
import {
  getBusinessGateway,
  getContractClient,
  getSecretsGateway,
  setActiveAiConfigId,
} from "../../../_lib/runtime";
import { Dialog } from "../../../_components/Dialog";
import { Field, inputClassName } from "../../../_components/Field";
import { CollectionHeader, CollectionTabs } from "../../../_components/CollectionChrome";
import { WorkIcon } from "../../../_components/WorkIcon";
import { ObjectMark, StatusTag } from "../../../../_ui/Elements";
import { useToast } from "../../../_components/Toast";
import { getNetworkStatus } from "../../../_lib/network-status";
import { useNetworkStatus } from "../../../_lib/use-network-status";
import {
  ANALYSIS_STAGE_LABEL,
  commitJdAnalysisTask,
  createAnalysisAbort,
  idleJdAnalysisState,
  runJdAnalysis,
  type JdAnalysisState,
} from "../../_lib/analysis";
import { JD_FIELD_LABEL, JdAnalysisReview, SOURCE_LABEL, formatJdValue } from "./JdAnalysisReview";

type Tab = "original" | "profile" | "related";
const JD_TABS = [
  { value: "original", label: "原文", icon: "paper" },
  { value: "profile", label: "画像", icon: "proof" },
  { value: "related", label: "关联", icon: "match" },
] as const;
const JD_CONTENT = "jd-detail-content";

const SCALAR_FIELDS = ["title", "company", "location", "employmentType", "seniority", "department"] as const;
const LIST_FIELDS = [
  "responsibilities",
  "requirements",
  "preferredQualifications",
  "hardSkills",
  "softSkills",
  "education",
  "languageRequirements",
  "keywords",
] as const;

type ScalarField = (typeof SCALAR_FIELDS)[number];
type ListField = (typeof LIST_FIELDS)[number];
type EditableField = ScalarField | ListField | "salaryRange" | "experienceYears";

interface EditingState {
  field: EditableField;
  text: string;
  extra: { min: string; max: string; currency: string; period: SalaryRange["period"] };
}

interface AiAvailability {
  configId: string;
  invocation: ProviderInvocation;
}

/** Evidence entries belonging to one top-level field. */
function fieldEvidence(evidence: readonly JdFieldEvidence[], field: string): JdFieldEvidence[] {
  const prefix = `/${field}`;
  return evidence.filter(
    (entry) => entry.fieldPath === prefix || entry.fieldPath.startsWith(`${prefix}/`),
  );
}

/** Only translate known fields and canonical list indexes; retain unknown pointers. */
function evidenceFieldLabel(path: string): string {
  const match = /^\/([^/]+)(?:\/(0|[1-9]\d*))?$/.exec(path);
  const field = match?.[1];
  const index = match?.[2];
  if (field && Object.hasOwn(JD_FIELD_LABEL, field)) {
    if (index === undefined) return JD_FIELD_LABEL[field]!;
    const number = Number(index);
    if ((LIST_FIELDS as readonly string[]).includes(field) && Number.isSafeInteger(number) && number < Number.MAX_SAFE_INTEGER) {
      return `${JD_FIELD_LABEL[field]} · 第 ${number + 1} 项`;
    }
  }
  return `未知字段（原路径：${path || "根路径"}）`;
}

function EvidenceSource({ entry }: { entry: JdFieldEvidence }) {
  const label = entry.source === "user" ? "我的输入" : (SOURCE_LABEL[entry.source] ?? "未知来源");
  return <>
    <StatusTag tone={entry.source === "user" ? "brand" : entry.source === "extracted" ? "info" : "quiet"}>{label}</StatusTag>{" "}
    {entry.source !== "user" ? <span>置信度 {Math.round(entry.confidence * 100)}%</span> : null}
    {entry.unavailable && entry.source !== "unavailable" ? <StatusTag tone="warning">未识别</StatusTag> : null}
  </>;
}

export function JdDetailClient({
  gateway: injectedGateway,
  client: injectedClient,
  checkAiProvider,
}: {
  gateway?: BusinessGateway;
  client?: ContractClient;
  /** Test hook: overrides the secrets-vault AI availability lookup. */
  checkAiProvider?: () => Promise<AiAvailability | null>;
} = {}) {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const networkStatus = useNetworkStatus();
  const networkAllowed = networkStatus === "online";
  const gatewayRef = useRef<BusinessGateway | null>(null);
  const gateway = injectedGateway ?? (gatewayRef.current ??= getBusinessGateway());
  const clientRef = useRef<ContractClient | null>(null);
  const client = injectedClient ?? (clientRef.current ??= getContractClient());

  const tabParam = searchParams.get("tab");
  const tab: Tab = tabParam === "profile" || tabParam === "related" ? tabParam : "original";

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [jd, setJd] = useState<JD | null>(null);
  const [highlight, setHighlight] = useState<{ start: number; end: number } | null>(null);
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [busy, setBusy] = useState(false);

  // API-06 analysis state
  const [ai, setAi] = useState<AiAvailability | null | undefined>(undefined);
  const [analysis, setAnalysis] = useState<JdAnalysisState>(idleJdAnalysisState);
  const [analysisTaskId, setAnalysisTaskId] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [adopted, setAdopted] = useState<Set<string>>(new Set());
  const abortRef = useRef<{ signal: AbortSignal; cancel: () => void } | null>(null);

  const reload = useCallback(async () => {
    const entity = await gateway.get("jds", id);
    if (!entity) {
      setNotFound(true);
    } else {
      setJd(entity as unknown as JD);
    }
    setLoading(false);
  }, [gateway, id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  // AI availability: default provider with a key in the secrets vault.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const lookup =
        checkAiProvider ??
        (async (): Promise<AiAvailability | null> => {
          const providers = await getSecretsGateway().listMasked();
          const chosen =
            providers.find((p) => p.isDefault && p.hasApiKey) ?? providers.find((p) => p.hasApiKey);
          if (!chosen) return null;
          return {
            configId: chosen.id,
            invocation: {
              providerId: chosen.providerId,
              model: chosen.model,
              ...(chosen.baseUrl ? { baseUrl: chosen.baseUrl } : {}),
            } as ProviderInvocation,
          };
        });
      const availability = await lookup();
      if (!cancelled) setAi(availability);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setTab = (next: Tab) => {
    router.replace(`/app/jds/${id}?tab=${next}`, { scroll: false });
  };

  const showEvidenceInOriginal = (entry: JdFieldEvidence) => {
    if (entry.evidenceRange) {
      setHighlight({ start: entry.evidenceRange.start, end: entry.evidenceRange.end });
    } else if (entry.evidenceText && jd && jd.rawText.includes(entry.evidenceText)) {
      const start = jd.rawText.indexOf(entry.evidenceText);
      const points = [...jd.rawText.slice(0, start)];
      setHighlight({ start: points.length, end: points.length + [...entry.evidenceText].length });
    } else {
      setHighlight(null);
    }
    setTab("original");
  };

  // ------------------------------------------------------------------
  // Field editing (evidence flips to source=user; F07-AC05 protection)
  // ------------------------------------------------------------------

  const startEdit = (field: EditableField) => {
    if (!jd) return;
    if (field === "salaryRange") {
      setEditing({
        field,
        text: "",
        extra: {
          min: jd.salaryRange?.minimum != null ? String(jd.salaryRange.minimum) : "",
          max: jd.salaryRange?.maximum != null ? String(jd.salaryRange.maximum) : "",
          currency: jd.salaryRange?.currency ?? "CNY",
          period: jd.salaryRange?.period ?? "month",
        },
      });
      return;
    }
    if (field === "experienceYears") {
      setEditing({
        field,
        text: "",
        extra: {
          min: jd.experienceYears?.minimumYears != null ? String(jd.experienceYears.minimumYears) : "",
          max: jd.experienceYears?.maximumYears != null ? String(jd.experienceYears.maximumYears) : "",
          currency: "CNY",
          period: "month",
        },
      });
      return;
    }
    const value = jd[field];
    setEditing({
      field,
      text: Array.isArray(value) ? value.join("\n") : ((value as string | null) ?? ""),
      extra: { min: "", max: "", currency: "CNY", period: "month" },
    });
  };

  const saveEdit = async () => {
    if (!jd || !editing) return;
    const { field } = editing;
    let value: unknown;
    if (field === "salaryRange") {
      value =
        editing.extra.min.trim() || editing.extra.max.trim()
          ? {
              minimum: editing.extra.min.trim() ? Number(editing.extra.min) : null,
              maximum: editing.extra.max.trim() ? Number(editing.extra.max) : null,
              currency: editing.extra.currency,
              period: editing.extra.period,
            }
          : null;
    } else if (field === "experienceYears") {
      value = buildExperienceYearsRange(
        editing.extra.min.trim() ? Number(editing.extra.min) : null,
        editing.extra.max.trim() ? Number(editing.extra.max) : null,
      );
    } else if ((LIST_FIELDS as readonly string[]).includes(field)) {
      value = editing.text
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
    } else {
      const trimmed = editing.text.trim();
      if ((field === "title" || field === "company") && trimmed.length === 0) {
        toast({ message: `${JD_FIELD_LABEL[field]}不能为空`, tone: "danger" });
        return;
      }
      value = trimmed.length > 0 ? trimmed : null;
    }

    const next: JD = { ...jd, [field]: value } as JD;
    const empty =
      value === null || (Array.isArray(value) && (value as unknown[]).length === 0);
    // User edit => the field's evidence becomes source=user; cleared fields
    // drop their evidence entirely (back to "no evidence").
    next.evidence = empty
      ? replaceFieldEvidence(jd.evidence, field, [])
      : replaceFieldEvidence(jd.evidence, field, userEditedEvidence(field, value));

    setBusy(true);
    try {
      const result = await gateway.update("jds", next as never, jd.meta.revision);
      if (result.status === "conflict") {
        toast({ message: "保存冲突：这份 JD 已在别处被修改，请刷新后重试", tone: "danger" });
        return;
      }
      if (result.status !== "ok") return;
      setJd(result.entity as unknown as JD);
      setEditing(null);
      toast({
        message: "已保存修改；重新分析时会先显示差异对比，不会覆盖你的修改",
        tone: "success",
      });
    } finally {
      setBusy(false);
    }
  };

  // ------------------------------------------------------------------
  // API-06 analysis + diff review (F07-AC05)
  // ------------------------------------------------------------------

  const startAnalysis = async () => {
    if (!jd || !ai) return;
    // The live monitor closes the gap between rendering and the click event.
    if (getNetworkStatus() !== "online") {
      toast({ message: "网络不可用，请联网后手动重试分析；本地内容已保留", tone: "info" });
      return;
    }
    // The request-time key channel resolves against the activated config.
    setActiveAiConfigId(ai.configId);
    const abort = createAnalysisAbort();
    abortRef.current = abort;
    setReviewOpen(false);
    const { taskId, state } = await runJdAnalysis({
      client,
      gateway,
      provider: ai.invocation,
      jd,
      signal: abort.signal,
      onUpdate: setAnalysis,
    });
    setAnalysisTaskId(taskId);
    if (state.phase === "reviewable" && state.result) {
      // Default adoption: changed, non-protected, available fields.
      const initial = new Set<string>();
      for (const diff of diffJdAnalysis(jd, state.result)) {
        if (diff.changed && !diff.protectedUserEdit && !diff.candidateUnavailable) {
          initial.add(diff.fieldPath);
        }
      }
      setAdopted(initial);
      setReviewOpen(true);
    }
  };

  const applyAdoption = async () => {
    if (!jd || !analysis.result) return;
    setBusy(true);
    try {
      const next = applyJdAnalysis(jd, analysis.result, [...adopted]);
      if (JSON.stringify(next) === JSON.stringify(jd)) {
        setReviewOpen(false);
        toast({ message: "没有字段被采纳，JD 未变化", tone: "info" });
        return;
      }
      const result = await gateway.update("jds", next as never, jd.meta.revision);
      if (result.status === "conflict") {
        toast({ message: "写入冲突：这份 JD 已在别处被修改，请刷新后重新分析", tone: "danger" });
        return;
      }
      if (result.status !== "ok") return;
      if (analysisTaskId) await commitJdAnalysisTask(gateway, analysisTaskId);
      setJd(result.entity as unknown as JD);
      setReviewOpen(false);
      toast({ message: "已采纳所选字段并更新 JD", tone: "success" });
    } finally {
      setBusy(false);
    }
  };

  const userEditedCount = useMemo(
    () => (jd ? jd.evidence.filter((entry) => entry.source === "user").length : 0),
    [jd],
  );

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------

  if (loading) {
    return <PageSkeleton kind="jd-detail" />;
  }

  if (notFound || !jd) {
    return (
      <div className="jd-collection jd-collection--detail jd-pathway">
        <CollectionHeader title="JD 不存在" />
        <div className="jd-entry-summary">
          <ObjectMark icon="job" tone="quiet" />
          <p>它可能已被删除，或链接有误。</p>
          <Link href="/app/jds" className="jd-btn jd-btn--secondary">
            <WorkIcon name="back" />返回 JD 库
          </Link>
        </div>
      </div>
    );
  }

  const analyzing = analysis.phase === "streaming" || analysis.phase === "partial";

  return (
    <div className="jd-collection jd-collection--detail jd-pathway">
      <CollectionHeader title={jd.title} back={
        <Link href="/app/jds" className="jd-collection-back">
          <WorkIcon name="back" />返回 JD 库
        </Link>
      } detail={
        <p className="jd-profile-meta">
          {jd.company}{jd.location ? ` · ${jd.location}` : ""}
          {jd.sourceUrl ? <a href={jd.sourceUrl} target="_blank" rel="noreferrer"><WorkIcon name="external" />来源链接</a> : null}
        </p>
      }>
        {jd.meta.archivedAt === null ? <Link href={`/app/match?jd=${encodeURIComponent(id)}`} className="jd-btn jd-btn--primary jd-collection-action"><WorkIcon name="match" />用此 JD 开始匹配</Link> : null}
        {analyzing ? (
          <button type="button" className="jd-work-button" onClick={() => abortRef.current?.cancel()}>取消分析</button>
        ) : null}
        {ai === null ? (
          <Link href="/app/settings" className="jd-btn jd-btn--secondary jd-collection-action">
            <WorkIcon name="settings" />前往 AI 设置
          </Link>
        ) : (
          <button type="button" className="jd-btn jd-btn--secondary jd-collection-action"
            disabled={analyzing || ai === undefined || !networkAllowed} data-loading={analyzing || undefined}
            onClick={() => void startAnalysis()}>
            <WorkIcon name="proof" />{jd.parseStatus === "raw" ? "开始分析" : "重新分析"}
          </button>
        )}
      </CollectionHeader>
      {jd.meta.archivedAt !== null ? <p className="jd-source-note" role="status"><WorkIcon name="archive" />此岗位已归档，请先在 JD 库恢复后再匹配。</p> : null}
      {ai === null ? <p className="jd-source-note" role="status"><WorkIcon name="ai" />分析需要 AI 配置。可继续查看和编辑本地岗位。</p> : null}
      {!networkAllowed ? (
        <p className="jd-source-note" role="status">
          <WorkIcon name="offline" />
          分析需要联网；{networkStatus === "offline" ? "当前离线" : "API 暂不可达"}。
          本地编辑和已有结果仍可使用，联网后请手动重试。
        </p>
      ) : null}

      {userEditedCount > 0 ? (
        <p className="jd-source-note" role="note">
          <WorkIcon name="edit" />
          你已手动修改 {userEditedCount} 处字段；重新分析会先展示差异对比，这些字段永远不会被自动覆盖。
        </p>
      ) : null}

      {/* 分析进度 / 错误（失败与取消都如实呈现，不伪装成功） */}
      {analysis.phase !== "idle" ? (
        <div
          className={`jd-alert mt-4`}
          data-tone={analysis.phase === "error" ? "danger" : "info"}
          role={analysis.phase === "error" ? "alert" : "status"}
        >
          <span className="jd-alert__label">
            {analysis.phase === "error"
              ? `分析失败（${analysis.error?.code ?? "未知"}）`
              : analysis.phase === "cancelled"
                ? "分析已取消"
                : analysis.phase === "reviewable"
                  ? "分析完成，待审核"
                  : "分析进行中"}
          </span>
          <p className="mt-1 text-xs">
            {analysis.phase === "error"
              ? `${analysis.error?.message ?? ""}${analysis.error?.retryable ? " 可以重试。" : ""}`
              : analysis.phase === "cancelled"
                ? "已取消；JD 未被修改，可重新发起分析。"
                : analysis.phase === "reviewable"
                  ? "结果未写入 JD，请在差异审核中选择采纳。"
                  : `${analysis.stage ? `阶段：${ANALYSIS_STAGE_LABEL[analysis.stage]} · ` : ""}${
                      analysis.partialFields.length > 0
                        ? `已收到 ${analysis.partialFields.length} 个字段草稿（尚未写入）`
                        : (analysis.progressNote ?? "等待事件…")
                    }`}
          </p>
          {analysis.phase === "reviewable" ? (
            <button
              type="button"
              className="jd-btn jd-btn--secondary mt-2 px-2 py-1 text-xs"
              onClick={() => setReviewOpen(true)}
            >
              打开差异审核
            </button>
          ) : null}
          {analysis.phase === "error" && analysis.error?.retryable ? (
            <button
              type="button"
              className="jd-btn jd-btn--secondary mt-2 px-2 py-1 text-xs"
              onClick={() => void startAnalysis()}
              disabled={!networkAllowed}
            >
              重试分析
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="jd-entry-tabs">
        <CollectionTabs label="JD 详情" options={JD_TABS} active={tab} onChange={setTab} panelId={JD_CONTENT} />
      </div>

      <div role="tabpanel" id={JD_CONTENT} aria-labelledby={`${JD_CONTENT}-${tab}`}>
      {tab === "original" ? (
        <section aria-label="原文" className="jd-source-layout">
          <OriginalText rawText={jd.rawText} highlight={highlight} onClearHighlight={() => setHighlight(null)} />
          <EvidenceList evidence={jd.evidence} onLocate={showEvidenceInOriginal} />
        </section>
      ) : null}

      {tab === "profile" ? (
        <section aria-label="画像" className="jd-profile-fields">
          {jd.warnings.length > 0 ? (
            <ul className="jd-alert" data-tone="info" aria-label="解析警告">
              {jd.warnings.map((warning, index) => (
                <li key={index} className="text-xs">
                  {warning.code}：{warning.message}
                </li>
              ))}
            </ul>
          ) : null}
          {SCALAR_FIELDS.map((field) => (
            <ProfileField
              key={field}
              jd={jd}
              field={field}
              onEdit={() => startEdit(field)}
              onLocate={showEvidenceInOriginal}
            />
          ))}
          <ProfileField jd={jd} field="salaryRange" onEdit={() => startEdit("salaryRange")} onLocate={showEvidenceInOriginal} />
          <ProfileField jd={jd} field="experienceYears" onEdit={() => startEdit("experienceYears")} onLocate={showEvidenceInOriginal} />
          {LIST_FIELDS.map((field) => (
            <ProfileField
              key={field}
              jd={jd}
              field={field}
              onEdit={() => startEdit(field)}
              onLocate={showEvidenceInOriginal}
            />
          ))}
        </section>
      ) : null}

      {tab === "related" ? <RelatedSection gateway={gateway} jd={jd} /> : null}
      </div>

      {/* 字段编辑器 */}
      {editing ? (
        <Dialog open title={`编辑${JD_FIELD_LABEL[editing.field]}`} onClose={() => { if (!busy) setEditing(null); }} footer={<>
          <button type="button" className="jd-btn jd-btn--secondary" onClick={() => setEditing(null)} disabled={busy}>取消</button>
          <button type="button" className="jd-btn jd-btn--primary" onClick={() => void saveEdit()} disabled={busy} data-loading={busy || undefined}>保存</button>
        </>}>
            <div className="mt-4">
              {(LIST_FIELDS as readonly string[]).includes(editing.field) ? (
                <Field label="每行一条">
                  {(props) => (
                    <textarea
                      {...props}
                      className={`${inputClassName} min-h-32`}
                      value={editing.text}
                      onChange={(event) => setEditing({ ...editing, text: event.target.value })}
                    />
                  )}
                </Field>
              ) : editing.field === "salaryRange" || editing.field === "experienceYears" ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={editing.field === "salaryRange" ? "最低" : "最低年限"}>
                    {(props) => (
                      <input
                        {...props}
                        type="number"
                        min="0"
                        className={inputClassName}
                        value={editing.extra.min}
                        onChange={(event) =>
                          setEditing({ ...editing, extra: { ...editing.extra, min: event.target.value } })
                        }
                      />
                    )}
                  </Field>
                  <Field label={editing.field === "salaryRange" ? "最高" : "最高年限"}>
                    {(props) => (
                      <input
                        {...props}
                        type="number"
                        min="0"
                        className={inputClassName}
                        value={editing.extra.max}
                        onChange={(event) =>
                          setEditing({ ...editing, extra: { ...editing.extra, max: event.target.value } })
                        }
                      />
                    )}
                  </Field>
                </div>
              ) : (
                <Field label={JD_FIELD_LABEL[editing.field] ?? editing.field}>
                  {(props) => (
                    <input
                      {...props}
                      className={inputClassName}
                      value={editing.text}
                      onChange={(event) => setEditing({ ...editing, text: event.target.value })}
                    />
                  )}
                </Field>
              )}
            </div>
            <p className="mt-2 text-xs text-ink-soft">保存后此字段标记为「我的修改」，后续 AI 分析不会覆盖它。</p>
        </Dialog>
      ) : null}

      {/* 差异审核（重新分析同样先过此视图，F07-AC05） */}
      {reviewOpen && analysis.result ? (
        <JdAnalysisReview
          jd={jd}
          result={analysis.result}
          adopted={adopted}
          onToggle={(fieldPath, adopt) => {
            setAdopted((current) => {
              const next = new Set(current);
              if (adopt) next.add(fieldPath);
              else next.delete(fieldPath);
              return next;
            });
          }}
          onAdoptAll={() => {
            const next = new Set<string>();
            for (const diff of diffJdAnalysis(jd, analysis.result!)) {
              if (diff.changed && !diff.protectedUserEdit && !diff.candidateUnavailable) {
                next.add(diff.fieldPath);
              }
            }
            setAdopted(next);
          }}
          onApply={() => void applyAdoption()}
          onDiscard={() => {
            setReviewOpen(false);
            toast({ message: "已放弃本次分析结果，JD 未变化", tone: "info" });
          }}
          busy={busy}
        />
      ) : null}
    </div>
  );
}

// OriginalText renders the raw JD body; evidence clicks highlight the exact
// unicode code-point range (or an evidenceText hit) via <mark>.
function OriginalText({
  rawText,
  highlight,
  onClearHighlight,
}: {
  rawText: string;
  highlight: { start: number; end: number } | null;
  onClearHighlight: () => void;
}) {
  const points = [...rawText];
  const inRange =
    highlight !== null &&
    Number.isInteger(highlight.start) &&
    Number.isInteger(highlight.end) &&
    highlight.end > highlight.start &&
    highlight.end <= points.length;
  return (
    <div>
      <p className="jd-jd-original jd-user-original whitespace-pre-wrap" data-testid="jd-raw-text">
        {inRange ? (
          <>
            {points.slice(0, highlight.start).join("")}
            <mark>{points.slice(highlight.start, highlight.end).join("")}</mark>
            {points.slice(highlight.end).join("")}
          </>
        ) : (
          rawText
        )}
      </p>
      {inRange ? (
        <button
          type="button"
          className="jd-btn jd-btn--secondary mt-2 px-2 py-1 text-xs"
          onClick={onClearHighlight}
        >
          清除证据高亮
        </button>
      ) : null}
    </div>
  );
}

function EvidenceList({
  evidence,
  onLocate,
}: {
  evidence: readonly JdFieldEvidence[];
  onLocate: (entry: JdFieldEvidence) => void;
}) {
  if (evidence.length === 0) {
    return <p className="jd-source-note"><WorkIcon name="proof" />暂无字段证据。运行分析或编辑字段后会在这里出现。</p>;
  }
  return (
    <div className="jd-source-evidence">
      <h2 className="jd-workflow-section-title"><WorkIcon name="proof" />字段证据</h2>
      <ul className="mt-2 space-y-2">
        {evidence.map((entry, index) => (
          <li key={`${entry.fieldPath}-${index}`} className="jd-evidence text-xs">
            <span className="break-all text-sm font-medium text-ink">{evidenceFieldLabel(entry.fieldPath)}</span>{" "}
            <EvidenceSource entry={entry} />
            {entry.evidenceText || entry.evidenceRange ? (
              <button
                type="button"
                className="jd-evidence-link"
                onClick={() => onLocate(entry)}
              >
                回看原文{entry.evidenceText ? `：「${entry.evidenceText.slice(0, 40)}」` : ""}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProfileField({
  jd,
  field,
  onEdit,
  onLocate,
}: {
  jd: JD;
  field: EditableField;
  onEdit: () => void;
  onLocate: (entry: JdFieldEvidence) => void;
}) {
  const value = (jd as unknown as Record<string, unknown>)[field];
  const entries = fieldEvidence(jd.evidence, field);
  const source = fieldSource(jd.evidence, field);
  const mixedSources = new Set(entries.map((entry) => entry.source)).size > 1;
  const isEmpty =
    value === null || value === undefined || (Array.isArray(value) && value.length === 0);

  return (
    <div className="jd-profile-field">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="jd-profile-field__name">{JD_FIELD_LABEL[field] ?? field}</span>
        <span className="jd-workflow-actions">
          <StatusTag tone={mixedSources ? "quiet" : source === "user" ? "brand" : source === "extracted" ? "info" : "quiet"}>
            {mixedSources ? "多种来源" : (SOURCE_LABEL[source] ?? "未知来源")}
          </StatusTag>
          <button type="button" className="jd-btn jd-btn--secondary" onClick={onEdit}>
            <WorkIcon name="edit" />编辑
          </button>
        </span>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm">
        {isEmpty ? <span className="text-ink-soft">（未填写）</span> : formatJdValue(value)}
      </p>
      {entries.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {entries.map((entry, index) => (
            <li key={index} className="jd-evidence text-xs">
              <span className="break-all text-sm font-medium text-ink">{evidenceFieldLabel(entry.fieldPath)}</span>{" "}
              <EvidenceSource entry={entry} />
              {entry.evidenceText || entry.evidenceRange ? (
                <button type="button" className="jd-evidence-link" onClick={() => onLocate(entry)}>
                  回看原文
                </button>
              ) : entry.source !== "user" ? (
                <span className="ml-2 text-ink-soft">无原文定位</span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function RelatedSection({ gateway, jd }: { gateway: BusinessGateway; jd: JD }) {
  const [groups, setGroups] = useState<{ type: EntityCollectionKey; ids: string[] }[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const entities = await gateway.exportEntities();
      const graph = buildDependencyGraph(entities);
      const plan = planDeletion("jds", jd.meta.id, graph);
      const order: EntityCollectionKey[] = [
        "applications",
        "resumeVariants",
        "mockInterviewSessions",
        "questions",
        "selfIntroDrafts",
      ];
      const grouped = order
        .map((type) => ({
          type,
          ids: plan.dependents.filter((d) => d.entityType === type).map((d) => d.entityId),
        }))
        .filter((group) => group.ids.length > 0);
      if (!cancelled) setGroups(grouped);
    })();
    return () => {
      cancelled = true;
    };
  }, [gateway, jd.meta.id]);

  const labels: Partial<Record<EntityCollectionKey, string>> = {
    applications: "投递",
    resumeVariants: "定向简历",
    mockInterviewSessions: "面试记录",
    questions: "面试题",
    selfIntroDrafts: "自我介绍",
  };

  if (groups === null) {
    return <p className="mt-6 text-sm text-ink-soft">正在读取关联实体…</p>;
  }
  return (
    <section aria-label="关联" className="jd-source-related">
      {jd.meta.archivedAt === null ? <div className="mb-4 flex flex-wrap gap-2">
        <Link href={`/app/applications?fromJd=${encodeURIComponent(jd.meta.id)}`} className="jd-btn jd-btn--secondary jd-collection-action"><WorkIcon name="plus" />记录投递</Link>
        <Link href={`/app/interview?jd=${encodeURIComponent(jd.meta.id)}`} className="jd-btn jd-btn--secondary jd-collection-action"><WorkIcon name="interview" />准备面试</Link>
      </div> : null}
      {groups.length === 0 ? (
        <p className="text-sm text-ink-soft">
          暂无关联的投递、定向简历或面试记录。开始匹配或创建投递后，可在这里查看关联。
        </p>
      ) : (
        <ul className="jd-profile-fields">
          {groups.map((group) => (
            <li key={group.type} className="jd-profile-field">
              <h2 className="text-sm font-medium">{labels[group.type] ?? group.type}</h2>
              <ul className="mt-2 list-disc pl-5 text-xs text-ink-soft">
                {group.ids.map((entityId) => (
                  <li key={entityId}>
                    <code>{entityId.slice(0, 8)}…</code>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
