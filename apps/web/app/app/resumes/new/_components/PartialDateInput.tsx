"use client";

import { Field, inputClassName } from "../../../_components/Field";
import type { PartialDate } from "@jdlens/contract-client/generated";

/**
 * PartialDate editor: year (required) + optional month. Resumes rarely need
 * a day; keeping two selects reduces invalid input paths.
 */
export function PartialDateInput({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: PartialDate | null | undefined;
  onChange: (value: PartialDate | null) => void;
  error?: string;
}) {
  const currentYear = new Date().getFullYear();
  const years: number[] = [];
  for (let year = currentYear + 10; year >= currentYear - 60; year -= 1) years.push(year);

  return (
    <Field label={label} error={error}>
      {(props) => (
        <div className="flex gap-2">
          <select
            {...props}
            className={inputClassName}
            value={value?.year ?? ""}
            onChange={(event) => {
              const year = Number(event.target.value);
              if (!year) {
                onChange(null);
                return;
              }
              onChange({ ...(value ?? {}), year } as PartialDate);
            }}
          >
            <option value="">年份</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year} 年
              </option>
            ))}
          </select>
          <select
            aria-label={`${label}月份`}
            className={inputClassName}
            value={value?.month ?? ""}
            disabled={!value}
            onChange={(event) => {
              if (!value) return;
              const month = Number(event.target.value);
              const next = { ...value };
              if (month) next.month = month;
              else delete next.month;
              onChange(next);
            }}
          >
            <option value="">月份（可选）</option>
            {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
              <option key={month} value={month}>
                {month} 月
              </option>
            ))}
          </select>
        </div>
      )}
    </Field>
  );
}
