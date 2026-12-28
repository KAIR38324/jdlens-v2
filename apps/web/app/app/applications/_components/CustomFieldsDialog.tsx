"use client";

/**
 * F10 自定义字段管理（F10-AC03/AC04）：新增/编辑/删除字段定义；删除前给出
 * 影响面报告（受影响条数 + 样例值），确认后逐条剥离各投递上的取值并移除
 * 定义。定义持久化在 shared-query ViewConfig 行的 cf.* 键（随备份走）。
 */
import { SelectField } from "../../_components/fields/SelectField";
import { useState } from "react";
import type { Application } from "@jdlens/contract-client/generated";
import {
  computeCustomFieldImpact,
  CUSTOM_FIELD_TYPES,
  CUSTOM_FIELD_TYPE_LABELS,
  type CustomFieldDef,
  type CustomFieldType,
} from "@jdlens/domain";
import { Dialog } from "../../_components/Dialog";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import { Field, inputClassName } from "../../_components/Field";
import { generateCustomFieldKey } from "../_lib/view-config";

export function CustomFieldsDialog({
  open,
  defs,
  applications,
  onChange,
  onDeleteDef,
  onClose,
}: {
  open: boolean;
  defs: readonly CustomFieldDef[];
  applications: readonly Application[];
  onChange: (defs: CustomFieldDef[]) => void;
  /** 删除定义并剥离所有投递上的取值（父组件执行批量 CAS 更新）。 */
  onDeleteDef: (key: string) => Promise<void>;
  onClose: () => void;
}) {
  const [label, setLabel] = useState("");
  const [type, setType] = useState<CustomFieldType>("text");
  const [options, setOptions] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomFieldDef | null>(null);
  const [busy, setBusy] = useState(false);

  const needsOptions = type === "select" || type === "multiselect";

  const addField = () => {
    const trimmed = label.trim();
    if (!trimmed) {
      setAddError("请填写字段名称");
      return;
    }
    if (defs.some((def) => def.label === trimmed)) {
      setAddError("已存在同名字段");
      return;
    }
    const optionList = options.split(/[,，]/).map((item) => item.trim()).filter(Boolean);
    if (needsOptions && optionList.length === 0) {
      setAddError("单选/多选字段至少需要一个选项");
      return;
    }
    setAddError(null);
    onChange([
      ...defs,
      { key: generateCustomFieldKey(defs), label: trimmed, type, options: needsOptions ? optionList : [] },
    ]);
    setLabel("");
    setOptions("");
    setType("text");
  };

  const updateDef = (key: string, patch: Partial<CustomFieldDef>) => {
    onChange(defs.map((def) => (def.key === key ? { ...def, ...patch } : def)));
  };

  const impact = deleteTarget ? computeCustomFieldImpact(defs, deleteTarget.key, applications) : null;

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await onDeleteDef(deleteTarget.key);
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Dialog open={open} title="自定义字段" scrollBodyLabel="管理字段" onClose={onClose}>
        <p className="text-xs text-ink-soft">
          字段会出现在表格可选列、筛选、看板卡片与详情编辑中；定义随视图配置保存在本地并随备份导出。
        </p>

        {defs.length === 0 ? (
          <p className="desk-dialog-group mt-3 px-4 py-3 text-sm text-ink-soft">
            还没有自定义字段。
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {defs.map((def) => (
              <li key={def.key} className="desk-dialog-group p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    aria-label={`字段名称：${def.label}`}
                    className={`${inputClassName} w-36`}
                    value={def.label}
                    onChange={(event) => updateDef(def.key, { label: event.target.value })}
                  />
                  <SelectField
                    aria-label={`字段类型：${def.label}`}
                    className={`${inputClassName} w-28`}
                    value={def.type}
                    onChange={(event) => updateDef(def.key, { type: event.target.value as CustomFieldType })}
                  >
                    {CUSTOM_FIELD_TYPES.map((item) => (
                      <option key={item} value={item}>
                        {CUSTOM_FIELD_TYPE_LABELS[item]}
                      </option>
                    ))}
                  </SelectField>
                  <button
                    type="button"
                    className="jd-btn jd-btn--secondary px-2 py-1 text-xs text-[var(--danger)]"
                    onClick={() => setDeleteTarget(def)}
                  >
                    删除
                  </button>
                </div>
                {def.type === "select" || def.type === "multiselect" ? (
                  <input
                    type="text"
                    aria-label={`选项：${def.label}`}
                    placeholder="选项，逗号分隔"
                    className={`${inputClassName} mt-2`}
                    value={def.options.join(",")}
                    onChange={(event) =>
                      updateDef(def.key, {
                        options: event.target.value.split(/[,，]/).map((item) => item.trim()).filter(Boolean),
                      })
                    }
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}

        <div className="desk-dialog-group mt-4 p-3">
          <h3 className="text-sm font-semibold">新增字段</h3>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <Field label="名称" error={addError ?? undefined}>
              {(props) => (
                <input {...props} type="text" className={`${inputClassName} w-36`} value={label} onChange={(event) => setLabel(event.target.value)} />
              )}
            </Field>
            <Field label="类型">
              {(props) => (
                <SelectField
                  {...props}
                  className={`${inputClassName} w-28`}
                  value={type}
                  onChange={(event) => setType(event.target.value as CustomFieldType)}
                >
                  {CUSTOM_FIELD_TYPES.map((item) => (
                    <option key={item} value={item}>
                      {CUSTOM_FIELD_TYPE_LABELS[item]}
                    </option>
                  ))}
                </SelectField>
              )}
            </Field>
            {needsOptions ? (
              <Field label="选项" description="逗号分隔">
                {(props) => (
                  <input {...props} type="text" className={`${inputClassName} w-44`} value={options} onChange={(event) => setOptions(event.target.value)} />
                )}
              </Field>
            ) : null}
            <button type="button" className="jd-btn jd-btn--primary" onClick={addField}>
              添加
            </button>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`删除字段「${deleteTarget?.label ?? ""}」`}
        destructive
        busy={busy}
        confirmLabel="确认删除字段"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        body={
          impact ? (
            <div className="space-y-2">
              <p>
                影响面：{impact.affectedCount}/{impact.totalCount} 条投递填写了该字段。
                {impact.sampleValues.length > 0 ? (
                  <>
                    {" "}样例值：{impact.sampleValues.map((value) => value ?? "（空）").join("、")}
                    {impact.affectedCount > impact.sampleValues.length ? " …" : ""}
                  </>
                ) : null}
              </p>
              <p>删除后，这些取值将从各投递上移除且不可恢复；字段定义本身随视图配置删除。</p>
            </div>
          ) : null
        }
      />
    </>
  );
}
