"use client";

import { SelectField } from "../../../../_components/fields/SelectField";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { BusinessGateway } from "@jdlens/local-data";
import { Dialog } from "../../../../_components/Dialog";
import { Field, inputClassName } from "../../../../_components/Field";
import { useToast } from "../../../../_components/Toast";
import { getContractClientForAiConfig, getSecretsGateway } from "../../../../_lib/runtime";
import { buildProviderInvocation } from "../../../../settings/_lib/connection-test";
import type { ResumeAsset, ResumeAssetData } from "../../../_lib/resume-asset";
import { commitAssistTask, evidenceRefResolves, runFieldAssist, type AssistCandidate, type AssistRunResult } from "../../../new/_lib/assist";
import {
  adoptableWritingText, compareWritingKeywords, getWritingEntry, snapshotWritingBullet, writingInstruction,
  type WritingJob, type WritingSnapshot, type WritingTarget,
} from "../_lib/writing";

type Keyword = ReturnType<typeof compareWritingKeywords>["terms"][number];
type ApplySuggestion = (snapshot: WritingSnapshot, text: string) => boolean;
type WritingReply = { snapshot: WritingSnapshot; result: AssistRunResult };

export function ResumeWritingDialog({ draft, kind, target, gateway, jobId, onJobChange, onClose, onApply }: {
  draft: ResumeAssetData;
  kind: ResumeAsset["kind"];
  target: WritingTarget;
  gateway: BusinessGateway;
  jobId: string;
  onJobChange: (id: string) => void;
  onClose: () => void;
  onApply: ApplySuggestion;
}) {
  const [jobs, setJobs] = useState<WritingJob[] | null>(null);
  const [jobError, setJobError] = useState(false);
  const [selectedBullet, setSelectedBullet] = useState(0);
  const bulletSelect = useRef<HTMLSelectElement>(null);
  const entry = getWritingEntry(draft, target)?.entry;
  const bulletIndex = Math.min(selectedBullet, (entry?.bullets.length ?? 0) - 1);
  const job = jobs?.find(item => item.meta.id === jobId);
  const comparison = useMemo(() => job && entry ? compareWritingKeywords(job, entry, bulletIndex) : null, [job, entry, bulletIndex]);
  const snapshot = snapshotWritingBullet(draft, kind, target, bulletIndex);
  const language = "language" in draft ? draft.language : "unknown";
  const englishBullet = snapshot && /\p{Script=Latin}/u.test(snapshot.fact.text) && !/\p{Script=Han}/u.test(snapshot.fact.text);
  const outputLanguage = language === "en-US" || (language !== "zh-CN" && englishBullet) ? "en-US" : "zh-CN";
  const entryLabel = `${target.sectionId === "work" ? "工作经历" : "项目经历"} · ${entry?.title || "未命名条目"}`;

  function jumpToBullet(index: number) {
    setSelectedBullet(index);
    bulletSelect.current?.focus();
  }

  useEffect(() => {
    let active = true;
    void gateway.list("jds").then(rows => {
      if (active) setJobs(rows.filter(row => row.meta.archivedAt === null).sort((a, b) => b.meta.updatedAt.localeCompare(a.meta.updatedAt)));
    }).catch(() => {
      if (active) { setJobs([]); setJobError(true); }
    });
    return () => { active = false; };
  }, [gateway]);

  return (
    <Dialog open wide title="岗位对照与写作建议" onClose={onClose}>
      <div className="rs2-writing-context">
        <p title={entryLabel}>{entryLabel}</p>
        <button type="button" className="jd-btn jd-btn--secondary" onClick={onClose}>关闭</button>
      </div>
      <div className="rs2-writing-grid">
        <section className="rs2-writing-job" aria-label="岗位对照">
          <Field label="岗位 JD">
            {props => (
              <SelectField {...props} className={inputClassName} value={job?.meta.id ?? ""} onChange={event => onJobChange(event.target.value)} disabled={!jobs?.length}>
                <option value="">{jobs === null ? "正在读取岗位库…" : jobs.length ? "选择一个岗位（可选）" : "当前没有可选岗位"}</option>
                {jobs?.map(item => <option key={item.meta.id} value={item.meta.id}>{item.title} · {item.company}</option>)}
              </SelectField>
            )}
          </Field>
          {jobError ? <p className="text-xs text-ink-soft" role="status">岗位库暂时无法读取。写作建议仍可使用。</p> : null}
          {jobs?.length === 0 && !jobError ? <Link href="/app/jds" className="rs2-writing-link">打开岗位库</Link> : null}
          {job && comparison ? (
            <>
              {comparison.terms.length > 0 ? <KeywordComparison terms={comparison.terms} onSelectBullet={jumpToBullet} /> : (
                <p className="text-xs text-ink-soft">{job.rawText ? "可以展开岗位原文，结合这段经历逐条核对。" : "这个岗位暂无可对照的关键词。"}</p>
              )}
              {comparison.raw && comparison.terms.length > 0 ? <p className="text-xs text-ink-soft">按岗位原文和本经历已填关键词对照。</p> : null}
              {job.rawText ? (
                <details className="rs2-writing-details">
                  <summary tabIndex={0}>查看岗位原文</summary>
                  <div className="rs2-writing-source" tabIndex={0}>{job.rawText}</div>
                </details>
              ) : null}
            </>
          ) : null}
        </section>

        <section className="rs2-writing-main" aria-label="逐条写作建议">
          {entry && snapshot ? (
            <>
              <Field label="要改写的要点">
                {props => (
                  <SelectField {...props} ref={bulletSelect} className={inputClassName} value={bulletIndex} onChange={event => setSelectedBullet(Number(event.target.value))}>
                    {entry.bullets.map((text, index) => <option key={index} value={index}>{index + 1}. {text.length > 46 ? `${text.slice(0, 46)}…` : text}</option>)}
                  </SelectField>
                )}
              </Field>
              <div className="rs2-writing-before">
                <h3>原要点</h3>
                <div className="rs2-writing-source" tabIndex={0} aria-label="原要点正文">{snapshot.fact.text}</div>
              </div>
              <WritingSuggestions
                key={JSON.stringify([snapshot.fact.entityId, target.itemId, bulletIndex, snapshot.fact.text, job?.meta.id])}
                snapshot={snapshot}
                matchedTerms={comparison?.terms.flatMap(term => term.current ?? []) ?? []}
                gateway={gateway}
                language={outputLanguage}
                onApply={onApply}
              />
            </>
          ) : <p className="rounded-md bg-paper p-3 text-ink-soft">{entry ? "先在编辑器写下一条事实要点，再来生成建议。" : "此条经历已变化。请返回编辑器重新选择。"}</p>}
        </section>
      </div>
    </Dialog>
  );
}

function KeywordComparison({ terms, onSelectBullet }: { terms: Keyword[]; onSelectBullet: (index: number) => void }) {
  const groups = [
    { label: "当前要点已写到", scope: "current", items: terms.filter(term => term.current) },
    { label: "本经历其他内容已写到", scope: "other", items: terms.filter(term => !term.current && (term.otherBullet >= 0 || term.alreadyTagged)) },
    { label: "本经历待核对", scope: "review", items: terms.filter(term => !term.current && term.otherBullet < 0 && !term.alreadyTagged) },
  ].filter(group => group.items.length > 0);
  const renderTerms = (items: Keyword[], scope: string) => (
    <ul className="rs2-writing-keywords">
      {items.map(item => <li key={item.term}>
        {scope === "other" && item.otherBullet >= 0 ? (
          <button type="button" className="rs2-writing-keyword" data-scope={scope} onClick={() => onSelectBullet(item.otherBullet)}
            aria-label={`查看包含「${item.term}」的第 ${item.otherBullet + 1} 条要点`}>{item.term} · {item.otherBullet + 1}</button>
        ) : <span className="rs2-writing-keyword" data-scope={scope}>{item.term}</span>}
      </li>)}
    </ul>
  );
  return (
    <div className="rs2-writing-comparison">
      {groups.map(group => <section key={group.scope} aria-label={group.label}>
        <h3>{group.label}</h3>
        {renderTerms(group.items.slice(0, 3), group.scope)}
        {group.items.length > 3 ? (
          <details className="rs2-writing-details">
            <summary tabIndex={0}>其余 {group.items.length - 3} 项</summary>
            {renderTerms(group.items.slice(3), group.scope)}
          </details>
        ) : null}
      </section>)}
    </div>
  );
}

function WritingSuggestions({ snapshot, matchedTerms, gateway, language, onApply }: {
  snapshot: WritingSnapshot;
  matchedTerms: string[];
  gateway: BusinessGateway;
  language: "zh-CN" | "en-US";
  onApply: ApplySuggestion;
}) {
  const toast = useToast();
  const active = useRef<AbortController | null>(null);
  const consumed = useRef(false);
  const generateButton = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [reply, setReply] = useState<WritingReply | null>(null);
  const [problem, setProblem] = useState<{ message: string; showSettings?: boolean } | null>(null);

  useEffect(() => () => {
    const controller = active.current;
    active.current = null;
    controller?.abort();
  }, []);

  async function start() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setCancelled(false);
    setProblem(null);
    setReply(null);
    try {
      const configs = await getSecretsGateway().listMasked();
      if (active.current !== controller) return;
      const config = configs.find(item => item.isDefault && item.hasApiKey) ?? configs.find(item => item.hasApiKey);
      if (!config) {
        setProblem({ message: "配置模型后即可生成建议。", showSettings: true });
        return;
      }
      const result = await runFieldAssist({
        client: getContractClientForAiConfig(config.id),
        gateway,
        provider: buildProviderInvocation(config),
        outputLanguage: language,
        fieldPath: snapshot.fact.fieldPath,
        currentValue: snapshot.fact.text,
        instruction: writingInstruction(snapshot, matchedTerms),
        factualContext: [snapshot.fact],
        signal: controller.signal,
        onUpdate: () => undefined,
      });
      if (active.current !== controller) return;
      if (result.state.error) {
        setProblem(result.state.error.code === "LOCAL_PERSIST"
          ? { message: "写作任务无法保存到本机。请重试。" }
          : { message: "生成暂未完成。可以重试或检查模型连接。", showSettings: true });
        return;
      }
      if (result.state.phase === "cancelled") setCancelled(true);
      else setReply({ snapshot, result });
    } catch {
      if (active.current === controller) setProblem({ message: "无法开始生成。可以重试或检查模型设置。", showSettings: true });
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  function cancel() {
    const controller = active.current;
    active.current = null;
    controller?.abort();
    setBusy(false);
    setCancelled(true);
  }

  function accept(candidate: AssistCandidate) {
    if (consumed.current || reply?.result.state.phase !== "reviewable") return;
    const text = adoptableWritingText(candidate, reply.snapshot);
    if (!text) return;
    if (!onApply(reply.snapshot, text)) {
      setProblem({ message: "要点已变化。请按当前内容重新生成。" });
      setReply(null);
      return;
    }
    consumed.current = true;
    void commitAssistTask(gateway, reply.result.taskId).catch(() => {
      toast({ message: "改写已应用。写作任务记录保存失败。", tone: "danger" });
    });
  }

  return (
    <div className="rs2-writing-suggestions">
      <p className="text-xs text-ink-soft">AI 使用当前要点原文及其中已写到的岗位用语。</p>
      <div className="rs2-writing-buttons">
        <button type="button" ref={generateButton} className={`jd-btn ${reply ? "jd-btn--secondary" : "jd-btn--primary"}`} onClick={() => void start()} aria-disabled={busy} data-loading={busy}>
          {reply ? "重新生成建议" : "生成写作建议"}
        </button>
        {busy ? <button type="button" className="jd-btn jd-btn--secondary" onClick={() => { cancel(); generateButton.current?.focus(); }}>取消生成</button> : null}
      </div>
      {busy || cancelled ? <p role="status" className="text-xs text-ink-soft">{busy ? "正在生成这条要点的建议…" : "已取消生成。"}</p> : null}
      {problem ? (
        <p role="status" className="rs2-writing-notice">{problem.message} {problem.showSettings ? <Link href="/app/settings" className="rs2-writing-link">打开模型设置</Link> : null}</p>
      ) : null}
      {reply ? <WritingResults reply={reply} onAccept={accept} /> : null}
    </div>
  );
}

function WritingResults({ reply, onAccept }: { reply: WritingReply; onAccept: (candidate: AssistCandidate) => void }) {
  const { candidates, missingQuestions } = reply.result.state;
  const fact = reply.snapshot.fact;
  const ready: AssistCandidate[] = [];
  const unverified: AssistCandidate[] = [];
  const questions = new Set(missingQuestions);
  for (const candidate of candidates) {
    const text = candidate.text.trim();
    if (candidate.evidenceLevel === "E3") {
      if (/[?？]$/u.test(text)) questions.add(text);
    } else if (adoptableWritingText(candidate, reply.snapshot)) {
      ready.push(candidate);
    } else if (text !== fact.text.trim()) {
      unverified.push(candidate);
    }
  }
  return (
    <div className="rs2-writing-results" aria-label="生成结果" aria-live="polite">
      {ready.map(candidate => {
        const evidence = [...new Set(candidate.evidenceRefs.filter(ref => evidenceRefResolves(ref, [fact])).map(ref =>
          ref.quote || [...fact.text].slice(ref.range?.start, ref.range?.end).join(""),
        ))];
        return (
          <article key={candidate.candidateId} className="rs2-writing-candidate">
            <h3>改写建议</h3>
            <p className="rs2-writing-candidate-text">{candidate.text.trim()}</p>
            {candidate.rationale ? <p className="text-xs text-ink-soft">{candidate.rationale}</p> : null}
            <div className="rs2-writing-evidence"><h4>原文依据</h4>{evidence.map(quote => <q key={quote}>{quote}</q>)}</div>
            {candidate.warnings.length ? <ul className="rs2-writing-questions">{candidate.warnings.map((warning, index) => <li key={`${warning.code}:${index}`}>{warning.message}</li>)}</ul> : null}
            <button type="button" className="jd-btn jd-btn--primary" onClick={() => onAccept(candidate)}>采用建议</button>
          </article>
        );
      })}
      {questions.size ? (
        <div className="rs2-writing-notice">
          <h3>可补充的事实</h3>
          <ul className="rs2-writing-questions">{[...questions].map(question => <li key={question}>{question}</li>)}</ul>
        </div>
      ) : null}
      {unverified.length ? (
        <details className="rs2-writing-details rs2-writing-notice">
          <summary tabIndex={0}>待核对的建议（{unverified.length} 条）</summary>
          <ul className="rs2-writing-questions">{unverified.map(candidate => <li key={candidate.candidateId}>{candidate.text}</li>)}</ul>
        </details>
      ) : null}
      {!ready.length && !questions.size && !unverified.length ? <p className="rs2-writing-notice">本次没有生成改写建议。可补充原要点后重试。</p> : null}
    </div>
  );
}
