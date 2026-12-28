"use client";

import { SelectField } from "../../../_components/fields/SelectField";
import { SuggestionField } from "../../../_components/fields/SuggestionField";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CollectionHeader, CollectionTabs } from "../../../_components/CollectionChrome";
import { WorkIcon } from "../../../_components/WorkIcon";
import { ObjectMark } from "../../../../_ui/Elements";
import type { JD, JdFetchResult, SalaryRange } from "@jdlens/contract-client/generated";
import {
  buildExperienceYearsRange,
  buildJdFromFetch,
  buildJdFromManual,
  buildJdFromPaste,
  isFetchableUrl,
} from "@jdlens/domain";
import type { BusinessGateway } from "@jdlens/local-data";
import type { ContractClient } from "@jdlens/contract-client";
import { getBusinessGateway, getContractClient } from "../../../_lib/runtime";
import { useNetworkStatus } from "../../../_lib/use-network-status";
import { ConfirmDialog } from "../../../_components/ConfirmDialog";
import { Dialog } from "../../../_components/Dialog";
import { Field, inputClassName } from "../../../_components/Field";
import { OfflineNotice } from "../../../_components/OfflineNotice";
import { useToast } from "../../../_components/Toast";
import { findJdDuplicates, type JdDuplicateMatch } from "../../_lib/dedup";
import { describeFetchError, localSchemeBlockedView, type FetchErrorView } from "../../_lib/errors";

type Tab = "paste" | "url" | "manual";

const CREATE_TABS = [
  { value: "paste", label: "粘贴正文", icon: "paper" },
  { value: "url", label: "从 URL 抓取", icon: "external" },
  { value: "manual", label: "手工创建", icon: "edit" },
] as const;

/** Pending creation while the user resolves a duplicate prompt. */
interface PendingCreate {
  build: () => JD;
  /** "副本" save adds this suffix note in the toast. */
  duplicateMatches: JdDuplicateMatch[];
}

interface UrlReview {
  result: JdFetchResult;
  title: string;
  company: string;
}

export function JdNewClient({
  initialTab = "paste",
  gateway: injectedGateway,
  client: injectedClient,
  onCreated,
}: {
  initialTab?: Tab;
  gateway?: BusinessGateway;
  client?: ContractClient;
  /** Test hook: called with the created id instead of router navigation. */
  onCreated?: (id: string) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const gatewayRef = useRef<BusinessGateway | null>(null);
  const gateway = injectedGateway ?? (gatewayRef.current ??= getBusinessGateway());
  const clientRef = useRef<ContractClient | null>(null);
  const client = injectedClient ?? (clientRef.current ??= getContractClient());

  const [tab, setTab] = useState<Tab>(initialTab);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<PendingCreate | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);

  // F14 离线门禁：URL 抓取依赖网络；离线/不可达时禁用并提示粘贴兜底。
  const networkStatus = useNetworkStatus();
  const networkAllowed = networkStatus === "online";

  // Paste tab state
  const [pasteText, setPasteText] = useState("");
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteCompany, setPasteCompany] = useState("");

  // URL tab state
  const [url, setUrl] = useState("");
  const [urlError, setUrlError] = useState<FetchErrorView | null>(null);
  const [review, setReview] = useState<UrlReview | null>(null);
  // 抓取进行中（驱动「取消」按钮）+ 中止控制器（F14）
  const [fetching, setFetching] = useState(false);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const fetchedOriginalRef = useRef<HTMLDivElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const returnToUrlRef = useRef(false);
  useLayoutEffect(() => {
    if (!review && returnToUrlRef.current) {
      returnToUrlRef.current = false;
      urlInputRef.current?.focus();
    }
  }, [review]);

  // Manual tab state
  const [manual, setManual] = useState({
    title: "",
    company: "",
    location: "",
    employmentType: "",
    seniority: "",
    department: "",
    salaryMin: "",
    salaryMax: "",
    salaryCurrency: "CNY",
    salaryPeriod: "month" as SalaryRange["period"],
    expMin: "",
    expMax: "",
    rawText: "",
    responsibilities: "",
    requirements: "",
    preferredQualifications: "",
    hardSkills: "",
    softSkills: "",
    education: "",
    languageRequirements: "",
    keywords: "",
  });

  const navigateTo = useCallback(
    (id: string) => {
      if (onCreated) {
        onCreated(id);
        return;
      }
      router.push(`/app/jds/${id}`);
    },
    [onCreated, router],
  );

  /**
   * Dedup gate shared by all three creation paths (F07-AC03): exact URL hash
   * first, then text similarity. A hit parks the creation in `pending` and
   * opens the merge/copy/cancel dialog — never an automatic merge.
   */
  const createWithDedup = useCallback(
    async (
      build: () => JD,
      candidate: { sourceUrl?: string | null; rawText?: string },
      options: { skipDedup?: boolean } = {},
    ) => {
      if (!options.skipDedup) {
        const matches = await findJdDuplicates(gateway, candidate);
        if (matches.length > 0) {
          setPending({ build, duplicateMatches: matches });
          return;
        }
      }
      const jd = build();
      const result = await gateway.create("jds", jd as never);
      if (result.status === "created") {
        toast({ message: "已保存 JD", tone: "success" });
        navigateTo(result.entity.meta.id);
      } else {
        toast({ message: "保存失败：相同 ID 的 JD 已存在，请重试", tone: "danger" });
      }
    },
    [gateway, navigateTo, toast],
  );

  const resolvePending = async (choice: "merge" | "copy" | "cancel") => {
    if (!pending) return;
    const { build, duplicateMatches } = pending;
    if (choice === "cancel") {
      setPending(null);
      return;
    }
    if (choice === "merge") {
      // Keep the existing JD; the draft is discarded and the user lands on
      // the existing detail page.
      setPending(null);
      toast({ message: "已保留现有 JD，本次输入未另存", tone: "info" });
      navigateTo(duplicateMatches[0]!.jd.meta.id);
      return;
    }
    // "copy": explicit user decision to save despite the duplicate.
    setPending(null);
    await createWithDedup(
      build,
      {},
      { skipDedup: true },
    );
  };

  // ------------------------------------------------------------------
  // Paste (F07-AC01: no AI involved)
  // ------------------------------------------------------------------

  const savePaste = async () => {
    setBusy(true);
    try {
      await createWithDedup(
        () =>
          buildJdFromPaste({
            id: crypto.randomUUID(),
            now: new Date().toISOString(),
            rawText: pasteText,
            title: pasteTitle,
            company: pasteCompany,
          }),
        { rawText: pasteText },
      );
    } finally {
      setBusy(false);
    }
  };

  // ------------------------------------------------------------------
  // URL fetch (API-05) with confirm-before-create review
  // ------------------------------------------------------------------

  const startFetch = async () => {
    const trimmed = url.trim();
    // Client-side scheme check consistent with SECURITY_URL_SCHEME_BLOCKED.
    if (!isFetchableUrl(trimmed)) {
      setUrlError(localSchemeBlockedView());
      setReview(null);
      return;
    }
    // F14 离线门禁：按钮已禁用，这里双保险（如键盘提交绕过 disabled）。
    if (!networkAllowed) return;
    const controller = new AbortController();
    fetchAbortRef.current = controller;
    setBusy(true);
    setFetching(true);
    setUrlError(null);
    try {
      const result = await client.fetchJd({ url: trimmed }, { signal: controller.signal });
      // 取消与响应竞速：已取消则丢弃结果，不进入 review。
      if (controller.signal.aborted) return;
      // FetchJdResponse is the frozen SuccessEnvelope: unwrap `data`.
      const payload = (result as unknown as { data: JdFetchResult }).data;
      setReview({
        result: payload,
        title: payload.titleCandidates[0] ?? "",
        company: "",
      });
    } catch (error) {
      if (controller.signal.aborted) {
        // 用户主动取消：不报错、不残留 review 状态。
        setUrlError(null);
        setReview(null);
      } else {
        setUrlError(describeFetchError(error));
        setReview(null);
      }
    } finally {
      setBusy(false);
      setFetching(false);
      fetchAbortRef.current = null;
    }
  };

  const cancelFetch = () => {
    fetchAbortRef.current?.abort();
  };

  const confirmFetchCreate = async () => {
    if (!review) return;
    setBusy(true);
    try {
      await createWithDedup(
        () =>
          buildJdFromFetch({
            id: crypto.randomUUID(),
            now: new Date().toISOString(),
            result: review.result,
            title: review.title,
            company: review.company,
          }),
        {
          sourceUrl: review.result.canonicalUrl ?? review.result.finalUrl,
          rawText: review.result.text,
        },
      );
    } finally {
      setBusy(false);
    }
  };

  // ------------------------------------------------------------------
  // Manual structured form
  // ------------------------------------------------------------------

  const saveManual = async () => {
    const salaryRange: SalaryRange | null =
      manual.salaryMin.trim() || manual.salaryMax.trim()
        ? {
            minimum: manual.salaryMin.trim() ? Number(manual.salaryMin) : null,
            maximum: manual.salaryMax.trim() ? Number(manual.salaryMax) : null,
            currency: manual.salaryCurrency,
            period: manual.salaryPeriod,
          }
        : null;
    const lines = (value: string) => value.split("\n");
    setBusy(true);
    try {
      await createWithDedup(
        () =>
          buildJdFromManual({
            id: crypto.randomUUID(),
            now: new Date().toISOString(),
            title: manual.title,
            company: manual.company,
            rawText: manual.rawText,
            location: manual.location,
            employmentType: manual.employmentType,
            seniority: manual.seniority,
            department: manual.department,
            salaryRange,
            experienceYears: buildExperienceYearsRange(
              manual.expMin.trim() ? Number(manual.expMin) : null,
              manual.expMax.trim() ? Number(manual.expMax) : null,
            ),
            responsibilities: lines(manual.responsibilities),
            requirements: lines(manual.requirements),
            preferredQualifications: lines(manual.preferredQualifications),
            hardSkills: lines(manual.hardSkills),
            softSkills: lines(manual.softSkills),
            education: lines(manual.education),
            languageRequirements: lines(manual.languageRequirements),
            keywords: lines(manual.keywords),
          }),
        { rawText: manual.rawText },
      );
    } finally {
      setBusy(false);
    }
  };

  const hasInput = !!(pasteText.trim() || pasteTitle.trim() || pasteCompany.trim() || url.trim() || review || Object.entries(manual).some(([key, value]) => key !== "salaryCurrency" && key !== "salaryPeriod" && value.trim()));
  const pasteValid = pasteText.trim().length > 0;
  const manualValid =
    manual.title.trim().length > 0 && manual.company.trim().length > 0 && manual.rawText.trim().length > 0;
  const reviewValid = review !== null && review.title.trim().length > 0;

  return (
    <div className="jd-collection jd-workflow jd-jd-entry jd-pathway">
      <CollectionHeader title="新建 JD" back={
        <Link href="/app/jds" className="jd-collection-back"
          onClick={event => { if (hasInput) { event.preventDefault(); setLeaveOpen(true); } }}>
          <WorkIcon name="back" />返回 JD 库
        </Link>
      } />
      <div className="jd-entry-tabs">
        <CollectionTabs label="创建方式" options={CREATE_TABS} active={tab} panelId="jd-new-content"
          onChange={key => { setTab(key); setUrlError(null); }} />
      </div>
      <div role="tabpanel" id="jd-new-content" aria-labelledby={`jd-new-content-${tab}`}>
      {tab === "paste" ? (
        <section aria-label="粘贴正文" className="jd-entry-sheet">
          <div className="jd-jd-entry__actions jd-entry-summary">
            <ObjectMark icon="paper" tone="brand" />
            <p>直接粘贴岗位正文即可保存，不需要 AI。保存后可在详情页随时发起结构化分析。</p>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              disabled={!pasteValid || busy}
              data-loading={busy || undefined}
              onClick={() => void savePaste()}
            >
              <WorkIcon name="check" />保存 JD
            </button>
          </div>
          <Field label="岗位正文" required>
            {(props) => (
              <textarea
                {...props}
                className={`${inputClassName} jd-entry-description`}
                value={pasteText}
                onChange={(event) => setPasteText(event.target.value)}
                placeholder="粘贴完整的职位描述正文…"
              />
            )}
          </Field>
          <div className="jd-entry-fields">
            <Field label="岗位标题">
              {(props) => (
                <input
                  {...props}
                  className={inputClassName}
                  value={pasteTitle}
                  onChange={(event) => setPasteTitle(event.target.value)}
                />
              )}
            </Field>
            <Field label="公司">
              {(props) => (
                <input
                  {...props}
                  className={inputClassName}
                  value={pasteCompany}
                  onChange={(event) => setPasteCompany(event.target.value)}
                />
              )}
            </Field>
          </div>

        </section>
      ) : null}

      {tab === "url" ? (
        <section aria-label="从 URL 抓取" className="jd-entry-sheet">
          {!review ? <>
          <div className="jd-entry-summary">
            <ObjectMark icon="link" tone="info" />
            <p>
              输入公开招聘页面地址（仅 http/https）。抓取成功后你会先确认标题、公司与正文，确认后才写入 JD
              库；失败时可直接改为粘贴正文。
            </p>
          </div>
          <Field label="招聘页面 URL" required>
            {(props) => (
              <input
                {...props}
                type="url"
                ref={urlInputRef}
                className={inputClassName}
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://…"
              />
            )}
          </Field>
          {!networkAllowed ? (
            <OfflineNotice description="离线期间无法抓取 URL，可改用粘贴正文。已保存的数据不受影响。" />
          ) : null}
          {!review ? <div className="flex gap-3">
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              disabled={url.trim().length === 0 || busy || !networkAllowed}
              data-loading={fetching || undefined}
              onClick={() => void startFetch()}
            >
              <WorkIcon name="download" />抓取
            </button>
            {fetching ? (
              <button
                type="button"
                className="jd-btn jd-btn--secondary"
                onClick={cancelFetch}
              >
                取消
              </button>
            ) : null}
          </div> : null}
          </> : null}

          {urlError ? (
            <div className="jd-alert" data-tone="danger" role="alert">
              <span className="jd-alert__label">
                {urlError.title}（{urlError.code}）
              </span>
              <p className="mt-1 text-sm">{urlError.suggestion}</p>
              <div className="mt-3 jd-workflow-actions">
                {urlError.retryable ? (
                  <button
                    type="button"
                    className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                    disabled={busy || !networkAllowed}
                    onClick={() => void startFetch()}
                  >
                    重试抓取
                  </button>
                ) : null}
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                  onClick={() => {
                    setTab("paste");
                    setUrlError(null);
                  }}
                >
                  改为粘贴正文
                </button>
              </div>
            </div>
          ) : null}

          {review ? (
          <div className="jd-entry-review">
            <h2 className="jd-workflow-section-title">确认抓取结果</h2>
              <div className="jd-jd-entry__actions mt-3">
                <button type="button" className="jd-work-button" onClick={() => fetchedOriginalRef.current?.focus()}><WorkIcon name="eye" />查看原文</button>
                <button type="button" className="jd-btn jd-btn--secondary" onClick={() => { returnToUrlRef.current = true; setReview(null); }}>返回修改 URL</button>
                <button type="button" className="jd-btn jd-btn--primary" disabled={!reviewValid || busy} data-loading={busy || undefined} onClick={() => void confirmFetchCreate()}>确认并保存</button>
              </div>
              <dl className="jd-entry-facts">
                <div className="flex gap-2">
                  <dt>最终地址</dt>
                  <dd className="break-all">{review.result.finalUrl}</dd>
                </div>
                <div className="flex gap-2">
                  <dt>重定向次数</dt>
                  <dd>{review.result.redirectCount}</dd>
                </div>
                <div className="flex gap-2">
                  <dt>正文长度</dt>
                  <dd>{review.result.text.length} 字符</dd>
                </div>
              </dl>
              {review.result.warnings.length > 0 ? (
                <ul className="mt-2 list-disc pl-5 text-xs text-ink-soft" aria-label="抓取警告">
                  {review.result.warnings.map((warning, index) => (
                    <li key={index}>
                      {warning.code}：{warning.message}
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="jd-entry-fields">
                <Field label="岗位标题" required description="可保留抓取候选或自行修改">
                  {(props) => (
                    <SuggestionField
                      {...props}
                      className={inputClassName}
                      value={review.title}
                      onChange={(event) => setReview({ ...review, title: event.target.value })}
                      suggestions={review.result.titleCandidates}
                    />
                  )}
                </Field>
                <Field label="公司">
                  {(props) => (
                    <input
                      {...props}
                      className={inputClassName}
                      value={review.company}
                      onChange={(event) => setReview({ ...review, company: event.target.value })}
                    />
                  )}
                </Field>
              </div>
              <div ref={fetchedOriginalRef} role="region" aria-label="抓取的岗位正文全文" tabIndex={0} className="jd-jd-entry__original jd-user-original mt-4 max-h-64 overflow-y-auto whitespace-pre-wrap">{review.result.text}</div>

            </div>
          ) : null}
        </section>
      ) : null}

      {tab === "manual" ? (
        <section aria-label="手工创建" className="jd-entry-sheet">
          <div className="jd-jd-entry__actions jd-entry-summary">
            <ObjectMark icon="edit" tone="brand" />
            <p>手动填写的字段会保留，后续 AI 分析不会覆盖它们。</p>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              disabled={!manualValid || busy}
              data-loading={busy || undefined}
              onClick={() => void saveManual()}
            >
              <WorkIcon name="check" />保存 JD
            </button>
          </div>
          <div className="jd-entry-fields">
            <Field label="岗位标题" required>
              {(props) => (
                <input
                  {...props}
                  className={inputClassName}
                  value={manual.title}
                  onChange={(event) => setManual({ ...manual, title: event.target.value })}
                />
              )}
            </Field>
            <Field label="公司" required>
              {(props) => (
                <input
                  {...props}
                  className={inputClassName}
                  value={manual.company}
                  onChange={(event) => setManual({ ...manual, company: event.target.value })}
                />
              )}
            </Field>
          </div>
          <Field label="岗位正文" required description="原文始终是匹配与分析的依据">
            {(props) => (
              <textarea
                {...props}
                className={`${inputClassName} jd-entry-description jd-entry-description--short`}
                value={manual.rawText}
                onChange={(event) => setManual({ ...manual, rawText: event.target.value })}
              />
            )}
          </Field>
          <div className="jd-entry-fields">
            <Field label="地点">
              {(props) => (
                <input
                  {...props}
                  className={inputClassName}
                  value={manual.location}
                  onChange={(event) => setManual({ ...manual, location: event.target.value })}
                />
              )}
            </Field>
            <Field label="雇佣类型" description="如：全职 / 兼职 / 实习">
              {(props) => (
                <input
                  {...props}
                  className={inputClassName}
                  value={manual.employmentType}
                  onChange={(event) => setManual({ ...manual, employmentType: event.target.value })}
                />
              )}
            </Field>
            <Field label="职级">
              {(props) => (
                <input
                  {...props}
                  className={inputClassName}
                  value={manual.seniority}
                  onChange={(event) => setManual({ ...manual, seniority: event.target.value })}
                />
              )}
            </Field>
            <Field label="部门">
              {(props) => (
                <input
                  {...props}
                  className={inputClassName}
                  value={manual.department}
                  onChange={(event) => setManual({ ...manual, department: event.target.value })}
                />
              )}
            </Field>
          </div>
          <fieldset className="jd-entry-group">
            <legend className="px-1 text-sm font-medium">薪资范围（可选）</legend>
            <div className="jd-entry-fields jd-entry-range">
              <Field label="最低">
                {(props) => (
                  <input
                    {...props}
                    type="number"
                    min="0"
                    className={inputClassName}
                    value={manual.salaryMin}
                    onChange={(event) => setManual({ ...manual, salaryMin: event.target.value })}
                  />
                )}
              </Field>
              <Field label="最高">
                {(props) => (
                  <input
                    {...props}
                    type="number"
                    min="0"
                    className={inputClassName}
                    value={manual.salaryMax}
                    onChange={(event) => setManual({ ...manual, salaryMax: event.target.value })}
                  />
                )}
              </Field>
              <Field label="币种">
                {(props) => (
                  <SelectField
                    {...props}
                    className={inputClassName}
                    value={manual.salaryCurrency}
                    onChange={(event) => setManual({ ...manual, salaryCurrency: event.target.value })}
                  >
                    <option value="CNY">CNY</option>
                    <option value="USD">USD</option>
                    <option value="HKD">HKD</option>
                    <option value="JPY">JPY</option>
                    <option value="EUR">EUR</option>
                  </SelectField>
                )}
              </Field>
              <Field label="周期">
                {(props) => (
                  <SelectField
                    {...props}
                    className={inputClassName}
                    value={manual.salaryPeriod}
                    onChange={(event) =>
                      setManual({ ...manual, salaryPeriod: event.target.value as SalaryRange["period"] })
                    }
                  >
                    <option value="month">月</option>
                    <option value="year">年</option>
                    <option value="day">日</option>
                    <option value="hour">小时</option>
                    <option value="unknown">未知</option>
                  </SelectField>
                )}
              </Field>
            </div>
          </fieldset>
          <fieldset className="jd-entry-group">
            <legend className="px-1 text-sm font-medium">经验要求（可选，年）</legend>
            <div className="jd-entry-fields">
              <Field label="最低年限">
                {(props) => (
                  <input
                    {...props}
                    type="number"
                    min="0"
                    className={inputClassName}
                    value={manual.expMin}
                    onChange={(event) => setManual({ ...manual, expMin: event.target.value })}
                  />
                )}
              </Field>
              <Field label="最高年限">
                {(props) => (
                  <input
                    {...props}
                    type="number"
                    min="0"
                    className={inputClassName}
                    value={manual.expMax}
                    onChange={(event) => setManual({ ...manual, expMax: event.target.value })}
                  />
                )}
              </Field>
            </div>
          </fieldset>
          <div className="jd-entry-fields">
            {(
              [
                ["responsibilities", "岗位职责"],
                ["requirements", "任职要求"],
                ["preferredQualifications", "加分项"],
                ["hardSkills", "硬技能"],
                ["softSkills", "软技能"],
                ["education", "教育要求"],
                ["languageRequirements", "语言要求"],
                ["keywords", "关键词"],
              ] as const
            ).map(([key, label]) => (
              <Field key={key} label={`${label}（每行一条）`}>
                {(props) => (
                  <textarea
                    {...props}
                    className={`${inputClassName} jd-entry-lines`}
                    value={manual[key]}
                    onChange={(event) => setManual({ ...manual, [key]: event.target.value })}
                  />
                )}
              </Field>
            ))}
          </div>

        </section>
      ) : null}

      </div>
      <ConfirmDialog open={leaveOpen} title="放弃尚未保存的输入？" body="返回 JD 库后，本页尚未保存的输入将丢失。" confirmLabel="放弃并返回" cancelLabel="继续编辑" destructive onCancel={() => setLeaveOpen(false)} onConfirm={() => { fetchAbortRef.current?.abort(); setLeaveOpen(false); router.push("/app/jds"); }} />
      {/* 重复检测三选（F07-AC03）：合并 / 另存为副本 / 取消 */}
      <Dialog
        open={pending !== null}
        title="发现可能重复的 JD"
        onClose={() => void resolvePending("cancel")}
        footer={
          <>
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              disabled={busy}
              onClick={() => void resolvePending("cancel")}
            >
              取消
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              disabled={busy}
              data-loading={busy || undefined}
              onClick={() => void resolvePending("copy")}
            >
              仍另存为副本
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              disabled={busy}
              onClick={() => void resolvePending("merge")}
            >
              合并到已有 JD
            </button>
          </>
        }
      >
        {pending ? (
          <>
            <p>以下已有 JD 与本次输入重复或高度相似：</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {pending.duplicateMatches.map((match) => (
                <li key={match.jd.meta.id}>
                  「{match.jd.title}」（{match.jd.company}）——
                  {match.reason === "same-url"
                    ? "来源 URL 相同"
                    : `正文相似度 ${Math.round((match.score ?? 0) * 100)}%`}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-ink-soft">
              「合并到已有 JD」保留已有记录并丢弃本次输入；「仍另存为副本」会创建一条独立记录；「取消」返回继续编辑。
            </p>
          </>
        ) : null}
      </Dialog>
    </div>
  );
}
