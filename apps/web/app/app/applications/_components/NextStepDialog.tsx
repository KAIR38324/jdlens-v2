"use client";

/**
 * F10 日历空白日期点击 → 设定下一步：选择投递、类型，日期已预填；
 * 可选同时记录一条时间线事件（buildNextStep + appendApplicationEvent，
 * 单事务落库）。
 */
import { SelectField } from "../../_components/fields/SelectField";
import { useState } from "react";
import type { Application } from "@jdlens/contract-client/generated";
import { NEXT_STEP_TYPES, NEXT_STEP_TYPE_LABELS, type NextStepType } from "@jdlens/domain";
import { Dialog } from "../../_components/Dialog";
import { Field, inputClassName } from "../../_components/Field";

export function NextStepDialog({
  date,
  applications,
  onSubmit,
  onClose,
}: {
  /** 预填日期（YYYY-MM-DD）。 */
  date: string;
  applications: readonly Application[];
  onSubmit: (app: Application, type: NextStepType, withEvent: boolean) => Promise<void>;
  onClose: () => void;
}) {
  const [applicationId, setApplicationId] = useState("");
  const [type, setType] = useState<NextStepType>("follow_up");
  const [withEvent, setWithEvent] = useState(true);
  const [busy, setBusy] = useState(false);

  const candidates = applications.filter((app) => app.meta.archivedAt === null);
  const selected = candidates.find((app) => app.meta.id === applicationId);

  return (
    <Dialog
      open
      title={`设定下一步（${date}）`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="jd-btn jd-btn--secondary" onClick={onClose} disabled={busy}>
            取消
          </button>
          <button
            type="button"
            className="jd-btn jd-btn--primary"
            data-loading={busy || undefined}
            disabled={!selected || busy}
            onClick={() => {
              if (!selected) return;
              setBusy(true);
              void onSubmit(selected, type, withEvent).finally(() => setBusy(false));
            }}
          >
            保存
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="投递" required>
          {(props) => (
            <SelectField {...props} className={inputClassName} value={applicationId} onChange={(event) => setApplicationId(event.target.value)}>
              <option value="">选择投递…</option>
              {candidates.map((app) => (
                <option key={app.meta.id} value={app.meta.id}>
                  {app.company} · {app.position}
                </option>
              ))}
            </SelectField>
          )}
        </Field>
        <Field label="类型">
          {(props) => (
            <SelectField {...props} className={inputClassName} value={type} onChange={(event) => setType(event.target.value as NextStepType)}>
              {NEXT_STEP_TYPES.map((item) => (
                <option key={item} value={item}>
                  {NEXT_STEP_TYPE_LABELS[item]}
                </option>
              ))}
            </SelectField>
          )}
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={withEvent} onChange={(event) => setWithEvent(event.target.checked)} />
          同时在时间线记录一条跟进事件
        </label>
      </div>
    </Dialog>
  );
}
