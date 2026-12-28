"use client";

import Link from "next/link";
import { ObjectMark } from "../../../../_ui/Elements";
import { useCallback, useEffect, useRef, useState } from "react";
import type { BusinessGateway } from "@jdlens/local-data";
import { getBusinessGateway } from "../../../_lib/runtime";
import { WorkIcon } from "../../../_components/WorkIcon";
import { Dialog } from "../../../_components/Dialog";
import { Field, inputClassName } from "../../../_components/Field";
import { useToast } from "../../../_components/Toast";
import { findJdDuplicates, type JdDuplicateMatch } from "../../_lib/dedup";
import {
  startHandoffSession,
  type HandoffDelivery,
  type HandoffFinalResult,
  type HandoffSession,
} from "../../_lib/handoff-client";
import {
  HANDOFF_ID_RE,
  type HandoffUnavailableReason,
} from "../../_lib/handoff-envelope";
import { buildJdFromHandoff } from "../../_lib/handoff-build";
import { startDesktopHandoffSession } from '../../_lib/desktop-handoff-client';

type HandoffView =
  | { kind: "connecting" }
  | { kind: "waiting"; timedOut: boolean }
  | { kind: "ready"; delivery: HandoffDelivery }
  | { kind: "saving"; delivery: HandoffDelivery }
  /** `ackConfirmed` false = JD 已在库，但扩展侧终局 ack 未收到（状态未知）。 */
  | { kind: "success"; jdId: string; merged: boolean; ackConfirmed: boolean }
  | { kind: "cancelled"; ackConfirmed: boolean }
  | { kind: "unavailable"; reason: HandoffUnavailableReason }
  /** deliver 后用户决策前本地发现已过 TTL：不得落库，扩展侧由 sweep 清除。 */
  | { kind: "expired-local" }
  /** `delivery` 仅保存失败时存在，用于「重试保存」回到确认页。 */
  | { kind: "error"; error: HandoffErrorView; delivery?: HandoffDelivery };

interface HandoffErrorView {
  title: string;
  /** 发生了什么。 */
  happened: string;
  /** 数据安全说明。 */
  safety: string;
  /** 下一步。 */
  next: string;
  /** 保存失败时允许回到确认页重试；协议校验失败不允许。 */
  canRetrySave: boolean;
}

interface PendingDuplicate {
  delivery: HandoffDelivery;
  matches: JdDuplicateMatch[];
}

/**
 * 「扩展侧已清除」判定白名单（M5-FE-A02-E1/R3）：只有 BG 终局 ack 为 ok，
 * 或错误语义本身保证当前已无活动 payload（expired/consumed/cancelled 墓碑
 * 均已先物理删除正文；not-found 表示 BG 确认 record 与墓碑都不存在）才可
 * 确认已清除。busy / no-delivery / nonce-mismatch / ack-timeout / disposed
 * 及任何未知错误一律按「状态未知」处理，不得声称已清除。
 */
const CLEARED_ACK_ERRORS: ReadonlySet<string> = new Set([
  "expired",
  "consumed",
  "cancelled",
  "not-found",
]);

function isClearedAck(ack: HandoffFinalResult | undefined): boolean {
  if (!ack) return false;
  return ack.ok === true || CLEARED_ACK_ERRORS.has(ack.error);
}

const UNAVAILABLE_VIEW: Record<
  HandoffUnavailableReason,
  { title: string; happened: string; next: string }
> = {
  "not-found": {
    title: "扩展中找不到这次交接",
    happened: "扩展侧没有与本次请求匹配的交接记录，可能已被清理，或来自另一个浏览器配置。",
    next: "请回到招聘页面，重新点击扩展图标发起交接。",
  },
  consumed: {
    title: "这次交接已被消费",
    happened: "该岗位的交接此前已经确认完成。每次交接只能使用一次，这是防止重复入库的安全设计。",
    next: "如需再次接收同一岗位，请回到招聘页面重新点击扩展图标发起交接。",
  },
  cancelled: {
    title: "这次交接已取消",
    happened: "本次交接已在之前被取消，扩展侧的内容已清除。",
    next: "如需接收该岗位，请回到招聘页面重新发起交接。",
  },
  expired: {
    title: "交接已过期",
    happened: "交接有效期为 10 分钟，本次交接已超过有效期，扩展侧的内容已按安全策略清除。",
    next: "请回到招聘页面，重新点击扩展图标发起交接。",
  },
  "origin-mismatch": {
    title: "交接来源地址不符",
    happened: "本次交接的目标地址与当前页面地址不一致，已按安全策略拒绝。",
    next: "请检查扩展设置中的 JDLens Web 地址是否与当前地址一致，然后重新发起交接。",
  },
  reserved: {
    title: "交接已在另一个页面进行",
    happened:
      "本次交接已被另一个打开的交接页面预留。每次交接只能由一个页面接收，这是防止重复入库的安全设计。",
    next: "请关闭本页，在最先打开的交接页面继续；或回到招聘页面重新发起交接。",
  },
};

/** CapturePayload.sourceType 的展示名（区别于 JD 库的 sourceType）。 */
const CAPTURE_SOURCE_LABEL: Record<string, string> = {
  "site-adapter": "站点适配器",
  "reader-mode": "阅读模式",
  "selected-text": "划词选区",
  manual: "手工补录",
  unknown: "未知",
};

/**
 * F08 第二次确认页（ADR §4.4–4.5）：只有 deliver 通过全部本地校验后才展示
 * 交接内容；确认 → 去重门 → 建档 → handoff-accept；取消 → handoff-cancel。
 * 页面本身不持久化任何交接数据。
 */
export function HandoffClient({
  handoffId,
  gateway: injectedGateway,
  timeoutMs,
  ackTimeoutMs,
  transport = 'web',
}: {
  handoffId: string | null;
  gateway?: BusinessGateway;
  timeoutMs?: number;
  /** 终局 ack 单次等待窗口（测试注入；默认 3000ms，见 handoff-client）。 */
  ackTimeoutMs?: number;
  transport?: 'web' | 'desktop';
}) {
  const toast = useToast();
  const gatewayRef = useRef<BusinessGateway | null>(null);
  const gateway = injectedGateway ?? (gatewayRef.current ??= getBusinessGateway());

  const [view, setView] = useState<HandoffView>({ kind: "connecting" });
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [pending, setPending] = useState<PendingDuplicate | null>(null);
  /** 取消终局进行中：锁定取消按钮，避免重复点击产生并发终局（R3）。 */
  const [cancelling, setCancelling] = useState(false);
  const sessionRef = useRef<HandoffSession | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const originalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!handoffId || !HANDOFF_ID_RE.test(handoffId)) {
      setView({
        kind: "error",
        error: {
          title: "交接链接无效",
          happened: "页面地址缺少合法的 handoffId 参数，无法与浏览器扩展建立交接。",
          safety: "未读取、展示或写入任何交接内容，本地数据不受影响。",
          next: "请回到招聘页面，点击浏览器扩展图标重新发起交接；不要手工拼接本页地址。",
          canRetrySave: false,
        },
      });
      return;
    }
    const session = (transport === 'desktop' ? startDesktopHandoffSession : startHandoffSession)({
      handoffId,
      timeoutMs,
      ackTimeoutMs,
      handlers: {
        onDelivered: (delivery) => {
          setTitle(delivery.payload.title);
          setCompany(delivery.payload.company);
          setView({ kind: "ready", delivery });
        },
        onUnavailable: (reason) => setView({ kind: "unavailable", reason }),
        onTimeout: () => setView({ kind: "waiting", timedOut: true }),
        onViolation: (reason) =>
          setView({
            kind: "error",
            error: {
              title: "交接数据未通过安全校验",
              happened: `收到的交接应答未通过校验：${reason}。已按 fail-closed 策略拒绝。`,
              safety: "交接内容未被展示，也未写入本地 JD 库；尚未收到扩展侧清理确认；请重新发起交接或等待其过期。",
              next: "请确认扩展为最新版本后，回到招聘页面重新发起交接。",
              canRetrySave: false,
            },
          }),
      },
    });
    sessionRef.current = session;
    setView({ kind: "waiting", timedOut: false });
    return () => {
      sessionRef.current = null;
      session.dispose();
    };
  }, [handoffId, timeoutMs, ackTimeoutMs, transport]);

  // 状态切换后把焦点移到主标题，屏幕阅读器可感知页面语境变化。
  useEffect(() => {
    if (view.kind === "ready" || view.kind === "error" || view.kind === "unavailable") {
      headingRef.current?.focus();
    }
  }, [view.kind]);

  /** deliver 后、决策前的本地 TTL 重查（M5-FE-A01：deliver 后过期不得产生 JD）。 */
  const isDeliveryExpired = useCallback(
    (delivery: HandoffDelivery) => Date.parse(delivery.expiresAt) <= Date.now(),
    [],
  );

  const doCreate = useCallback(
    async (delivery: HandoffDelivery, editedTitle: string, editedCompany: string) => {
      const jd = buildJdFromHandoff({
        id: crypto.randomUUID(),
        now: new Date().toISOString(),
        payload: delivery.payload,
        title: editedTitle,
        company: editedCompany,
      });
      const result = await gateway.create("jds", jd as never);
      if (result.status !== "created") {
        throw new Error("相同 ID 的 JD 已存在");
      }
      const jdId = result.entity.meta.id;
      // ADR §4.5 + M5-FE-A01：建档成功后回 accept 并等待扩展终局 ack。
      const ack = await sessionRef.current?.sendAccept();
      if (ack?.ok) {
        toast({ message: "已保存 JD", tone: "success" });
        setView({ kind: "success", jdId, merged: false, ackConfirmed: true });
        return;
      }
      if (ack && !ack.ok && ack.error !== "ack-timeout" && ack.error !== "disposed") {
        // 扩展确定性拒绝（过期/已取消/墓碑冲突）：交接已终结，不得留下
        // 孤儿 JD —— 回滚刚才的建立，如实告知。
        await gateway.remove("jds", jdId);
        setView({
          kind: "error",
          error: {
            title: "交接已失效，未保存",
            happened: `扩展拒绝了本次交接的确认（${ack.error}）：交接可能已过期或在别处被处理。`,
            safety:
              "刚创建的 JD 已回滚删除，本地 JD 库没有残留；扩展侧的交接内容也已按安全策略终结。",
            next: "如需接收该岗位，请回到招聘页面重新点击扩展图标发起交接。",
            canRetrySave: false,
          },
        });
        return;
      }
      // ack 未到达（ack-timeout/disposed）：JD 保留，但不得宣称扩展已清除。
      toast({ message: "已保存 JD（扩展确认状态未知）", tone: "info" });
      setView({ kind: "success", jdId, merged: false, ackConfirmed: false });
    },
    [gateway, toast],
  );

  const saveWithDedup = useCallback(
    async (delivery: HandoffDelivery, options: { skipDedup?: boolean } = {}) => {
      // M5-FE-A01：保存前重查 TTL，deliver 后过期不再产生 JD。
      if (isDeliveryExpired(delivery)) {
        setView({ kind: "expired-local" });
        return;
      }
      setView({ kind: "saving", delivery });
      try {
        if (!options.skipDedup) {
          const matches = await findJdDuplicates(gateway, {
            sourceUrl: delivery.payload.sourceUrl,
            rawText: delivery.payload.rawText,
          });
          if (matches.length > 0) {
            setPending({ delivery, matches });
            setView({ kind: "ready", delivery });
            return;
          }
        }
        await doCreate(delivery, title, company);
      } catch (error) {
        setView({
          kind: "error",
          error: {
            title: "保存到 JD 库失败",
            happened: `写入本地 JD 库时出错：${error instanceof Error ? error.message : "未知错误"}。`,
            safety:
              "本次交接没有产生任何 JD 记录，也没有通知扩展确认；尚未收到扩展侧清理确认；可重试保存或取消交接。",
            next: "可以重试保存；若持续失败，可选择取消交接后从扩展重新发起。",
            canRetrySave: true,
          },
          delivery,
        });
      }
    },
    [gateway, title, company, doCreate, isDeliveryExpired],
  );

  const resolveDuplicate = useCallback(
    async (choice: "merge" | "copy" | "cancel") => {
      if (!pending) return;
      const { delivery, matches } = pending;
      setPending(null);
      if (choice === "cancel") {
        setView({ kind: "ready", delivery });
        return;
      }
      if (isDeliveryExpired(delivery)) {
        setView({ kind: "expired-local" });
        return;
      }
      if (choice === "merge") {
        // 内容已在 JD 库中：交接目的达成，按已消费通知扩展并等待 ack。
        setView({ kind: "saving", delivery });
        const ack = await sessionRef.current?.sendAccept();
        const confirmed = ack?.ok === true;
        if (!confirmed && ack && ack.error !== "ack-timeout" && ack.error !== "disposed") {
          // 扩展确定性拒绝：内容本就在库中，无数据损失，如实说明。
          toast({ message: "交接已在扩展侧终结（内容原本就已在 JD 库中）", tone: "info" });
        } else {
          toast({ message: "已保留现有 JD，本次交接未另存", tone: "info" });
        }
        setView({
          kind: "success",
          jdId: matches[0]!.jd.meta.id,
          merged: true,
          ackConfirmed: confirmed,
        });
        return;
      }
      await saveWithDedup(delivery, { skipDedup: true });
    },
    [pending, saveWithDedup, toast, isDeliveryExpired],
  );

  const cancelHandoff = useCallback(async () => {
    // R3：进入取消终局即锁定按钮（等价互斥），杜绝快速重复点击产生并发
    // 终局；BG ack 自动重试在 session 内部进行，不受影响。
    setCancelling(true);
    try {
      const ack = await sessionRef.current?.sendCancel();
      // 「已清除」白名单判定：仅 ok 或 BG 保证无活动 payload 的终局错误
      // （expired/consumed/cancelled/not-found）；busy/no-delivery/
      // nonce-mismatch/ack-timeout/disposed/未知错误一律状态未知。
      setView({ kind: "cancelled", ackConfirmed: isClearedAck(ack) });
    } finally {
      setCancelling(false);
    }
  }, []);

  /** ack 超时后的手动重试（终局幂等，重复发送安全）。 */
  const retryFinalAck = useCallback(
    async (kind: "accept" | "cancel") => {
      const session = sessionRef.current;
      if (!session) return;
      const ack = kind === "accept" ? await session.sendAccept() : await session.sendCancel();
      // accept 只有 ok 才算确认（拒绝路径已回滚 JD，不在本视图）；cancel 用
      // 与 cancelHandoff 相同的「已清除」白名单（M5-FE-A02-E1/R3）。
      const confirmed = kind === "accept" ? ack.ok === true : isClearedAck(ack);
      if (!confirmed) return; // 仍未知/被拒绝：保持当前视图与文案不变。
      setView((current) => {
        if (current.kind === "success") return { ...current, ackConfirmed: true };
        if (current.kind === "cancelled") return { ...current, ackConfirmed: true };
        return current;
      });
    },
    [],
  );

  // ------------------------------------------------------------------
  // 渲染
  // ------------------------------------------------------------------

  const readyDelivery = view.kind === "ready" || view.kind === "saving" ? view.delivery : null;
  const saving = view.kind === "saving";

  return (
    <div className="jd-collection jd-workflow jd-jd-entry jd-pathway">
      <header className="jd-collection-header jd-handoff-head">
        {view.kind === "connecting" || view.kind === "waiting" ? (
          <Link href="/app/jds" className="jd-collection-back"><WorkIcon name="back" />返回 JD 库</Link>
        ) : null}
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="jd-jd-entry__title outline-none"
        >
          {view.kind === "success"
            ? "交接完成"
            : view.kind === "cancelled"
              ? "交接已取消"
              : view.kind === "expired-local"
                ? "交接已过期"
                : view.kind === "unavailable"
                  ? UNAVAILABLE_VIEW[view.reason].title
                  : view.kind === "error"
                    ? view.error.title
                    : view.kind === "waiting" && view.timedOut
                      ? "未收到扩展交接"
                      : "接收扩展交接"}
        </h1>
      </header>

      {view.kind === "connecting" ? (
        <p role="status" className="jd-entry-summary">
          <ObjectMark icon="link" tone="info" />
          正在准备交接通道…
        </p>
      ) : null}

      {view.kind === "waiting" ? (
        <section aria-label="等待扩展交接" className="jd-entry-sheet">
          {view.timedOut ? (
            <div className="jd-alert" data-tone="danger" role="alert">
              <span className="jd-alert__label">超过 20 秒未收到扩展交接</span>
              <p className="mt-1 text-sm">可能的原因：</p>
              <ul className="mt-1 list-disc pl-5 text-sm">
                <li>浏览器扩展未安装，或未更新到支持交接的版本；</li>
                <li>扩展设置中的 JDLens Web 地址与当前页面地址不一致；</li>
                <li>本次交接已超过 10 分钟有效期，被扩展自动清理。</li>
              </ul>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                  onClick={() => {
                    sessionRef.current?.retry();
                    setView({ kind: "waiting", timedOut: false });
                  }}
                >
                  重试连接
                </button>
              </div>
            </div>
          ) : (
            <p role="status" className="jd-entry-summary">
                <ObjectMark icon="clock" tone="info" />
              已向浏览器扩展发送就绪信号，等待交接内容送达。本页面由扩展在抓取岗位后自动打开，通常只需几秒。
            </p>
          )}
          <p className="text-xs text-ink-soft">
            交接内容只经本页面内的安全通道传输，不会出现在地址栏，也不会被上传到任何服务器。
          </p>
        </section>
      ) : null}

      {readyDelivery ? (
        <section aria-label="确认交接内容" className="jd-entry-sheet">
          <div className="jd-entry-summary">
            <ObjectMark icon="job" tone="brand" />
            <p>核对后保存到本地；取消会请求清除，并显示确认结果。</p>
          </div>
          <div className="jd-entry-fields">
            <Field label="岗位标题" required description="来自扩展抓取，可修改">
              {(props) => (
                <input
                  {...props}
                  className={inputClassName}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                />
              )}
            </Field>
            <Field label="公司" description="来自扩展抓取，可修改">
              {(props) => (
                <input
                  {...props}
                  className={inputClassName}
                  value={company}
                  onChange={(event) => setCompany(event.target.value)}
                />
              )}
            </Field>
          </div>
          <div className="jd-jd-entry__actions">
            <button type="button" className="jd-work-button" onClick={() => originalRef.current?.focus()}><WorkIcon name="eye" />查看原文</button>
            <button type="button" className="jd-btn jd-btn--secondary" disabled={saving || cancelling} onClick={() => void cancelHandoff()}>取消</button>
            <button type="button" className="jd-btn jd-btn--primary" disabled={title.trim().length === 0 || saving} data-loading={saving || undefined} onClick={() => void saveWithDedup(readyDelivery)}><WorkIcon name="check" />保存到 JD 库</button>
          </div>
          <dl className="jd-entry-facts">
            <div className="flex gap-2">
              <dt>来源 URL</dt>
              <dd className="break-all">{readyDelivery.payload.sourceUrl}</dd>
            </div>
            <div className="flex gap-2">
              <dt>适配器来源</dt>
              <dd>
                {CAPTURE_SOURCE_LABEL[readyDelivery.payload.sourceType] ?? "未知"}
                {readyDelivery.payload.adapterId ? `（${readyDelivery.payload.adapterId}）` : ""}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt>地点</dt>
              <dd>{readyDelivery.payload.location ?? "未填写"}</dd>
            </div>
            <div className="flex gap-2">
              <dt>抓取时间</dt>
              <dd>{readyDelivery.payload.capturedAt}</dd>
            </div>
          </dl>
          <div>
            <h2 className="jd-workflow-section-title">岗位正文（全文）</h2>
            <div
              ref={originalRef}
              role="region"
              aria-label="岗位正文全文"
              tabIndex={0}
              className="jd-jd-entry__original jd-user-original mt-2 max-h-96 overflow-y-auto whitespace-pre-wrap"
            >
              {readyDelivery.payload.rawText}
            </div>
          </div>

        </section>
      ) : null}

      {view.kind === "success" ? (
        <section aria-label="交接完成" className="jd-entry-sheet">
          <p role="status" className="jd-entry-summary">
            <ObjectMark icon="success" tone="success" />
            {transport === 'desktop' ? (view.ackConfirmed
              ? (view.merged ? 'JD 库中已有相同岗位，已保留现有记录并清除待接收草稿。' : '岗位已保存到本地 JD 库，待接收草稿已清除。本次交接已完成，不能重复使用。')
              : '岗位已保存到本地 JD 库，但桌面接收通道的清理确认尚未收到。可安全重试确认；未清理草稿将在有效期后清除。') : view.ackConfirmed
              ? view.merged
                ? "JD 库中已有相同岗位，已保留现有记录；扩展侧已收到确认并清除交接内容。"
                : "岗位已保存到本地 JD 库，扩展侧已收到确认并清除交接内容。本次交接已完成，不能重复使用。"
              : view.merged
                ? "JD 库中已有相同岗位，已保留现有记录；但未收到扩展侧的清除确认——交接内容是否已清除尚不确定；可重试确认，未清除的内容将在有效期后清理。"
                : "岗位已保存到本地 JD 库；但未收到扩展侧的清除确认——交接内容是否已清除尚不确定；可重试确认，未清除的内容将在有效期后清理。"}
          </p>
          {!view.ackConfirmed ? (
            <div className="jd-alert" data-tone="warning" role="alert">
              <span className="jd-alert__label">扩展确认状态未知</span>
              <p className="mt-1 text-sm">
                本地数据不受影响；可重试确认扩展侧已清除本次交接（重试安全，不会重复保存）。
              </p>
              <div className="mt-3">
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                  onClick={() => void retryFinalAck("accept")}
                >
                  重试扩展确认
                </button>
              </div>
            </div>
          ) : null}
          <div className="jd-workflow-actions">
            <Link href={`/app/jds/${view.jdId}`} className="jd-btn jd-btn--primary">
              查看 JD
            </Link>
            <Link href="/app/jds" className="jd-btn jd-btn--secondary">
              返回 JD 库
            </Link>
          </div>
        </section>
      ) : null}

      {view.kind === "cancelled" ? (
        <section aria-label="交接已取消" className="jd-entry-sheet">
          <p role="status" className="jd-entry-summary">
            <ObjectMark icon="undo" tone="quiet" />
            {transport === 'desktop' ? (view.ackConfirmed
              ? '已取消本次交接，待接收草稿已清除，本地没有创建任何 JD。'
              : '已请求取消，但桌面接收通道的清理确认尚未收到。请重试确认或等待草稿过期；本地没有创建任何 JD。') : view.ackConfirmed
              ? "已通知扩展取消本次交接，扩展侧的内容已清除，本地没有创建任何记录。"
              : "已发送取消请求，但未收到扩展侧的清除确认——交接内容是否已清除尚不确定；可重试确认，未清除的内容将在有效期后清理；本地没有创建任何记录。"}
          </p>
          {!view.ackConfirmed ? (
            <div className="mt-3">
              <button
                type="button"
                className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                onClick={() => void retryFinalAck("cancel")}
              >
                重试扩展确认
              </button>
            </div>
          ) : null}
          <Link href="/app/jds" className="jd-btn jd-btn--secondary">
            返回 JD 库
          </Link>
        </section>
      ) : null}

      {view.kind === "expired-local" ? (
        <section aria-label="交接已过期" className="jd-entry-sheet">
          <div className="jd-alert" data-tone="danger" role="alert">
            <span className="jd-alert__label">交接已超过 10 分钟有效期</span>
            <p className="mt-1 text-sm">
              本次交接在确认前已超过有效期，为安全起见不能再保存，本地没有创建任何记录。
            </p>
            <p className="mt-1 text-sm">
              扩展侧将不再接受本次交接的确认，残留内容会由扩展自动清除。
            </p>
          </div>
          <Link href="/app/jds" className="jd-btn jd-btn--secondary">
            返回 JD 库
          </Link>
        </section>
      ) : null}

      {view.kind === "unavailable" ? (
        <section aria-label="交接不可用" className="jd-entry-sheet">
          <div className="jd-alert" data-tone="danger" role="alert">
            <span className="jd-alert__label">{UNAVAILABLE_VIEW[view.reason].title}</span>
            <p className="mt-1 text-sm">{UNAVAILABLE_VIEW[view.reason].happened}</p>
            <p className="mt-1 text-sm">{UNAVAILABLE_VIEW[view.reason].next}</p>
          </div>
          <p className="text-xs text-ink-soft">
            数据安全：本次交接没有展示或写入任何内容，本地 JD 库没有变化。
          </p>
          <Link href="/app/jds" className="jd-btn jd-btn--secondary">
            返回 JD 库
          </Link>
        </section>
      ) : null}

      {view.kind === "error" ? (
        <section aria-label="交接错误" className="jd-entry-sheet">
          <div className="jd-alert" data-tone="danger" role="alert">
            <span className="jd-alert__label">{view.error.title}</span>
            <p className="mt-1 text-sm">{view.error.happened}</p>
            <p className="mt-1 text-sm">{view.error.safety}</p>
            <p className="mt-1 text-sm">{view.error.next}</p>
          </div>
          <div className="jd-workflow-actions">
            {view.error.canRetrySave ? (
              <button
                type="button"
                className="jd-btn jd-btn--primary"
                onClick={() => {
                  if (view.delivery) setView({ kind: "ready", delivery: view.delivery });
                }}
              >
                重试保存
              </button>
            ) : null}
            {view.error.canRetrySave ? (
              <button
                type="button"
                className="jd-btn jd-btn--secondary"
                disabled={cancelling}
                onClick={() => void cancelHandoff()}
              >
                取消交接
              </button>
            ) : null}
            <Link href="/app/jds" className="jd-btn jd-btn--secondary">
              返回 JD 库
            </Link>
          </div>
        </section>
      ) : null}

      {/* 重复检测三选（复用 F07-AC03 模式）：合并 / 另存为副本 / 取消 */}
      <Dialog
        open={pending !== null}
        title="发现可能重复的 JD"
        onClose={() => void resolveDuplicate("cancel")}
        footer={
          <>
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() => void resolveDuplicate("cancel")}
            >
              取消
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() => void resolveDuplicate("copy")}
            >
              仍另存为副本
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              onClick={() => void resolveDuplicate("merge")}
            >
              合并到已有 JD
            </button>
          </>
        }
      >
        {pending ? (
          <>
            <p>以下已有 JD 与本次交接内容重复或高度相似：</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {pending.matches.map((match) => (
                <li key={match.jd.meta.id}>
                  「{match.jd.title}」（{match.jd.company}）——
                  {match.reason === "same-url"
                    ? "来源 URL 相同"
                    : `正文相似度 ${Math.round((match.score ?? 0) * 100)}%`}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-ink-soft">
              「合并到已有 JD」保留已有记录并丢弃本次交接内容；「仍另存为副本」会创建一条独立记录；「取消」返回继续确认。
            </p>
          </>
        ) : null}
      </Dialog>
    </div>
  );
}
