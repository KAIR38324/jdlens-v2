"use client";

import { useEffect, useRef, useState } from "react";
import type { ContractClient } from "@jdlens/contract-client";
import type { ProviderInvocation } from "@jdlens/contract-client/generated";
import type { BusinessGateway } from "@jdlens/local-data";
import { Field, inputClassName } from "../../../_components/Field";
import {
  commitAssistTask,
  idleAssistState,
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
    // Track the aiTask id for commit-on-accept: runFieldAssist persists the
    // row before streaming; read it back via the gateway afterwards.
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
    // Find the latest aiTask row for commit tracking.
    const rows = await gateway.listTaskStates("aiTask");
    const latest = rows.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))[0];
    taskIdRef.current = latest?.id ?? null;
    return result;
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
      await commitAssistTask(gateway, taskIdRef.current);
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
          <span className="jd-alert__label">生成失败</span>
          <p className="mt-1 text-sm">
            {state.error.message}（{state.error.code}）
            {state.error.retryable ? " · 可以重试" : " · 请检查 AI 配置或网络"}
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
        <ul className="space-y-3" aria-label="候选列表">
          {visibleCandidates.length === 0 ? (
            <li className="text-sm text-ink-soft">所有候选均已拒绝。</li>
          ) : (
            visibleCandidates.map((candidate) => (
              <CandidateCard
                key={candidate.candidateId}
                candidate={candidate}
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
      ) : null}

      <p className="text-xs leading-relaxed text-ink-soft">
        候选只是建议：未经你点击「采用」或「应用编辑」，不会写入简历草稿。
      </p>
    </section>
  );
}

function CandidateCard({
  candidate,
  editing,
  onAccept,
  onEdit,
  onReject,
  onEditChange,
  onEditCancel,
}: {
  candidate: AssistCandidate;
  editing: { candidateId: string; text: string } | null;
  onAccept: (text: string) => void;
  onEdit: () => void;
  onReject: () => void;
  onEditChange: (text: string) => void;
  onEditCancel: () => void;
}) {
  const isEditing = editing?.candidateId === candidate.candidateId;
  return (
    <li className="jd-ai-candidate space-y-3">
      <p className="jd-ai-candidate__hint">
        AI 候选 · 证据等级 {candidate.evidenceLevel}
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

      <div className="flex flex-wrap gap-2">
        {isEditing ? (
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
        )}
      </div>
    </li>
  );
}
