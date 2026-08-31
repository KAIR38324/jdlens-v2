"use client";

import { useEffect, useRef, useState } from "react";
import type { ContractClient } from "@jdlens/contract-client";
import type { ProviderInvocation } from "@jdlens/contract-client/generated";
import type { BusinessGateway } from "@jdlens/local-data";
import { Field, inputClassName } from "../../../_components/Field";
import {
  candidateAdoptability,
  commitAssistTask,
  idleAssistState,
  LOCAL_PERSIST_ERROR_CODE,
  runFieldAssist,
  type AssistCandidate,
  type AssistState,
} from "../_lib/assist";
import type { AssistRequest } from "./step-props";

/**
 * AI candidate review area (F02-AC05, TRD AI 交互).
 *
 * Hard rules implemented here:
 * - candidates render with evidence level + rationale + evidence quotes and
 *   the jd-ai-candidate visual marker (non-color identification);
 * - nothing reaches the draft until the user clicks 采用 / 应用编辑;
 * - 拒绝 dismisses a candidate locally; 取消 aborts the stream;
 * - states: streaming / partial / reviewable / error / cancelled.
 */
export function AiAssistPanel({
  request,
  provider,
  client,
  gateway,
  outputLanguage,
  factualContext,
  onClose,
}: {
  request: AssistRequest;
  provider: ProviderInvocation;
  client: ContractClient;
  gateway: BusinessGateway;
  outputLanguage: "zh-CN" | "en-US";
  factualContext: { entityId: string; itemId: string | null; fieldPath: string; text: string }[];
  onClose: () => void;
}) {
  const [instruction, setInstruction] = useState("");
  const [state, setState] = useState<AssistState>(idleAssistState);
  const [rejected, setRejected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<{ candidateId: string; text: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const taskIdRef = useRef<string | null>(null);

  const busy = state.phase === "streaming" || state.phase === "partial";

  const run = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setRejected(new Set());
    setEditing(null);
    // The aiTask id for commit-on-accept comes from THIS run's explicit
    // return value — never inferred from the globally latest aiTask row,
    // which a concurrent panel or tab could have updated (B-03).
    const result = await runFieldAssist({
      client,
      gateway,
      provider,
      outputLanguage,
      fieldPath: request.fieldPath,
      currentValue: request.currentValue,
      instruction,
      factualContext,
      signal: controller.signal,
      onUpdate: setState,
    });
    taskIdRef.current = result.taskId;
    return result.state;
  };

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const visibleCandidates = state.candidates.filter(
    (candidate) => !rejected.has(candidate.candidateId),
  );

  const accept = async (text: string) => {
    request.onAccept(text);
    if (taskIdRef.current) {
      // WR-03: a commit-stage persistence failure must not throw past the
      // panel. The adopted text is already in the draft (user's explicit
      // action stands); the panel stays open with a visible LOCAL_PERSIST
      // error so the dishonest "committed" state is never implied.
      try {
        await commitAssistTask(gateway, taskIdRef.current);
      } catch (error) {
        setState((prev) => ({
          ...prev,
          phase: "error",
          progressNote: null,
          error: {
            code: LOCAL_PERSIST_ERROR_CODE,
            message: `采用内容已写入草稿，但 AI 任务状态无法写入本地存储：${
              error instanceof Error ? error.message : "未知错误"
            }。`,
            retryable: false,
          },
        }));
        return;
      }
    }
    onClose();
  };

  return (
    <section
      aria-label={`AI 候选审核区：${request.contextLabel}`}
      className="mt-6 space-y-4 rounded-[var(--radius)] border border-hairline bg-surface p-4"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-base font-semibold">
          AI 候选审核区 <span className="text-sm font-normal text-ink-soft">· {request.contextLabel}</span>
        </h3>
        <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={onClose}>
          关闭
        </button>
      </div>

      <Field label="给 AI 的要求" description="例如：突出量化结果；控制在一百字以内。">
        {(props) => (
          <input
            {...props}
            className={inputClassName}
            value={instruction}
            onChange={(event) => setInstruction(event.target.value)}
            disabled={busy}
          />
        )}
      </Field>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="jd-btn jd-btn--primary"
          data-loading={busy || undefined}
          disabled={busy}
          onClick={() => void run()}
        >
          {busy ? "正在生成…" : state.phase === "idle" ? "生成候选" : "重新生成"}
        </button>
        {busy ? (
          <button
            type="button"
            className="jd-btn jd-btn--secondary"
            onClick={() => abortRef.current?.abort()}
          >
            取消
          </button>
        ) : null}
      </div>

      {busy && state.progressNote ? (
        <p className="text-xs text-ink-soft" role="status">
          {state.progressNote}
        </p>
      ) : null}

      {state.phase === "cancelled" ? (
        <div className="jd-alert" data-tone="warning" role="status">
          <span className="jd-alert__label">已取消</span>
          <p className="mt-1 text-sm">生成已取消，未产生任何写入。可以调整要求后重新生成。</p>
        </div>
      ) : null}

      {state.phase === "error" && state.error ? (
        <div className="jd-alert" data-tone="danger" role="alert">
          <span className="jd-alert__label">
            {state.error.code === LOCAL_PERSIST_ERROR_CODE ? "本地保存失败" : "生成失败"}
          </span>
          <p className="mt-1 text-sm">
            {state.error.message}（{state.error.code}）
            {state.error.retryable
              ? " · 可以重试"
              : state.error.code === LOCAL_PERSIST_ERROR_CODE
                ? " · 请检查浏览器本地存储是否可用"
                : " · 请检查 AI 配置或网络"}
          </p>
        </div>
      ) : null}

      {state.phase === "partial" ? (
        <div className="jd-alert" data-tone="warning" role="status">
          <span className="jd-alert__label">部分完成</span>
          <p className="mt-1 text-sm">流提前结束，只收到部分候选。可以重新生成。</p>
        </div>
      ) : null}

      {state.phase === "reviewable" || state.phase === "partial" ? (
        <>
          {state.missingQuestions.length > 0 ? (
            <div className="jd-alert" data-tone="info" role="status">
              <span className="jd-alert__label">AI 需要向你确认的问题</span>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
                {state.missingQuestions.map((question, index) => (
                  <li key={index}>{question}</li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-ink-soft">
                回答这些问题后更新上方事实并重新生成，AI 才能给出有证据的候选。
              </p>
            </div>
          ) : null}
          <ul className="space-y-3" aria-label="候选列表">
            {visibleCandidates.length === 0 ? (
              <li className="text-sm text-ink-soft">所有候选均已拒绝。</li>
            ) : (
              visibleCandidates.map((candidate) => (
                <CandidateCard
                  key={candidate.candidateId}
                  candidate={candidate}
                  factualContext={factualContext}
                  editing={editing}
                  onAccept={(text) => void accept(text)}
                  onEdit={() => setEditing({ candidateId: candidate.candidateId, text: candidate.text })}
                  onReject={() =>
                    setRejected((current) => new Set(current).add(candidate.candidateId))
                  }
                  onEditChange={(text) => setEditing({ candidateId: candidate.candidateId, text })}
                  onEditCancel={() => setEditing(null)}
                />
              ))
            )}
          </ul>
        </>
      ) : null}

      <p className="text-xs leading-relaxed text-ink-soft">
        候选只是建议：只有带事实证据的候选（证据等级 E1/E2）可以点击「采用」或「应用编辑」写入草稿；
        E3 推断只会转为追问，证据不明的候选一律禁止写入。
      </p>
    </section>
  );
}

function CandidateCard({
  candidate,
  factualContext,
  editing,
  onAccept,
  onEdit,
  onReject,
  onEditChange,
  onEditCancel,
}: {
  candidate: AssistCandidate;
  factualContext: { entityId: string; itemId: string | null; fieldPath: string; text: string }[];
  editing: { candidateId: string; text: string } | null;
  onAccept: (text: string) => void;
  onEdit: () => void;
  onReject: () => void;
  onEditChange: (text: string) => void;
  onEditCancel: () => void;
}) {
  const isEditing = editing?.candidateId === candidate.candidateId;
  // Fact-safety boundary (PRD §12.2, B-02/F-R2-B02): only E1/E2 candidates
  // with at least one evidence reference that verifiably resolves to THIS
  // run's factual context expose write actions; E3 becomes a follow-up
  // question; unknown / unresolvable / empty-shell evidence is fail-safe
  // blocked.
  const adoptability = candidateAdoptability(candidate, factualContext);
  return (
    <li className="jd-ai-candidate space-y-3">
      <p className="jd-ai-candidate__hint">
        AI 候选 · 证据等级 {candidate.evidenceLevel}
        {adoptability === "question" ? " · 推断，仅作追问" : ""}
        {adoptability === "blocked" ? " · 证据不足，禁止写入" : ""}
      </p>
      {isEditing ? (
        <Field label="编辑候选文本">
          {(props) => (
            <textarea
              {...props}
              className={`${inputClassName} min-h-24`}
              value={editing.text}
              onChange={(event) => onEditChange(event.target.value)}
            />
          )}
        </Field>
      ) : (
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{candidate.text}</p>
      )}

      <div className="jd-system-analysis">
        <p className="jd-system-analysis__title">AI 的理由</p>
        <p className="mt-1 text-xs leading-relaxed">{candidate.rationale || "（未提供理由）"}</p>
      </div>

      {candidate.evidenceRefs.length > 0 ? (
        <ul className="space-y-1" aria-label="事实证据">
          {candidate.evidenceRefs.map((evidence, index) => (
            <li key={index} className="jd-evidence text-xs">
              <span className="jd-evidence__path">
                {evidence.entityType}:{evidence.fieldPath}
              </span>
              {evidence.quote ? <span className="block">{evidence.quote}</span> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-ink-soft">无事实证据引用（请自行核对候选中的数字与事实）。</p>
      )}

      {candidate.warnings.length > 0 ? (
        <ul className="list-disc space-y-0.5 pl-5 text-xs text-[var(--warning)]" aria-label="警告">
          {candidate.warnings.map((warning, index) => (
            <li key={index}>
              {warning.message}（{warning.code}）
            </li>
          ))}
        </ul>
      ) : null}

      {adoptability === "question" ? (
        <div className="jd-system-analysis">
          <p className="jd-system-analysis__title">这段内容需要你先确认</p>
          <p className="mt-1 text-xs leading-relaxed">
            以上是 AI 基于有限信息的推断（E3），不能直接写入简历。请结合上方
            「需要确认的问题」补充事实后重新生成；在此之前不提供任何写入口径。
          </p>
        </div>
      ) : null}

      {adoptability === "blocked" ? (
        <div className="jd-alert" data-tone="warning" role="status">
          <span className="jd-alert__label">已按安全策略禁止写入</span>
          <p className="mt-1 text-sm">
            该候选的证据等级无法确认或完全缺少事实证据，系统不提供采用或编辑入口。
            你可以拒绝它，或补充事实后重新生成。
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {adoptability === "adoptable" ? (
          isEditing ? (
            <>
              <button
                type="button"
                className="jd-btn jd-btn--primary px-2 py-1 text-xs"
                onClick={() => onAccept(editing.text)}
              >
                应用编辑后的文本
              </button>
              <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={onEditCancel}>
                放弃编辑
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="jd-btn jd-btn--primary px-2 py-1 text-xs"
                onClick={() => onAccept(candidate.text)}
              >
                采用
              </button>
              <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={onEdit}>
                编辑后采用
              </button>
              <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={onReject}>
                拒绝
              </button>
            </>
          )
        ) : (
          <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={onReject}>
            移除该候选
          </button>
        )}
      </div>
    </li>
  );
}
