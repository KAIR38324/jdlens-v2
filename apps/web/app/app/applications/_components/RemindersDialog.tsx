"use client";

/**
 * F10 提醒面板：到期/逾期/面试后未跟进/长期停留，按类别分组、按严重级着色；
 * 点击条目打开对应投递详情。提醒由 computeApplicationReminders 在加载与每次
 * 变更后补算（本地规则，不发系统通知）。
 */
import type { Application } from "@jdlens/contract-client/generated";
import type { ApplicationReminder, ApplicationReminderKind } from "@jdlens/domain";
import { Dialog } from "../../_components/Dialog";

const KIND_LABELS: Readonly<Record<ApplicationReminderKind, string>> = {
  "due-today": "今日待办",
  overdue: "已逾期",
  "interview-follow-up": "面试待跟进",
  stale: "长期无进展",
};

const KIND_ORDER: readonly ApplicationReminderKind[] = ["overdue", "due-today", "interview-follow-up", "stale"];

export function RemindersDialog({
  open,
  reminders,
  applications,
  onOpenDetail,
  onClose,
}: {
  open: boolean;
  reminders: readonly ApplicationReminder[];
  applications: readonly Application[];
  onOpenDetail: (applicationId: string) => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} title="投递提醒" scrollBodyLabel="提醒列表" onClose={onClose}>
      {reminders.length === 0 ? (
        <p className="text-sm text-ink-soft">当前没有需要处理的提醒。</p>
      ) : (
        <div className="space-y-4">
          {KIND_ORDER.map((kind) => {
            const items = reminders.filter((reminder) => reminder.kind === kind);
            if (items.length === 0) return null;
            return (
              <section key={kind} aria-label={KIND_LABELS[kind]}>
                <h3 className="text-sm font-semibold">
                  {KIND_LABELS[kind]}
                  <span className="ml-1 text-xs text-ink-soft">（{items.length}）</span>
                </h3>
                <ul className="mt-2 space-y-1.5">
                  {items.map((reminder) => {
                    const exists = applications.some((app) => app.meta.id === reminder.applicationId);
                    return (
                      <li key={reminder.id}>
                        <button
                          type="button"
                          className="jd-alert w-full text-left"
                          data-tone={reminder.severity}
                          onClick={() => onOpenDetail(reminder.applicationId)}
                          disabled={!exists}
                        >
                          <span className="block text-sm font-medium">{reminder.title}</span>
                          <span className="mt-0.5 block text-xs">{reminder.detail}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </Dialog>
  );
}
