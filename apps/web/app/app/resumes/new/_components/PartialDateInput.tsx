"use client";

import { SelectField } from "../../../_components/fields/SelectField";
import { Field, inputClassName } from "../../../_components/Field";
import type { PartialDate } from "@jdlens/contract-client/generated";

function changePrecision(year: number, month: number | undefined, day: number | undefined): PartialDate {
  if (!month) return { year };
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day && day <= lastDay ? { year, month, day } : { year, month };
}

/**
 * PartialDate editor: year (required) + optional month. Resumes rarely need
 * a day; existing detailed dates retain their day when the new month allows it.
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
  if (value?.year && !years.includes(value.year)) {
    years.push(value.year);
    years.sort((a, b) => b - a);
  }

  return (
    <Field label={label} error={error}>
      {(props) => (
        <div className="flex gap-2">
          <SelectField
            {...props}
            className={inputClassName}
            value={value?.year ?? ""}
            onChange={(event) => {
              const year = Number(event.target.value);
              if (!year) {
                onChange(null);
                return;
              }
              onChange(changePrecision(year, value?.month, value?.day));
            }}
          >
            <option value="">年份</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year} 年
              </option>
            ))}
          </SelectField>
          <SelectField
            aria-label={`${label}月份`}
            className={inputClassName}
            value={value?.month ?? ""}
            disabled={!value}
            onChange={(event) => {
              if (!value) return;
              onChange(changePrecision(value.year, Number(event.target.value), value.day));
            }}
          >
            <option value="">月份（可选）</option>
            {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
              <option key={month} value={month}>
                {month} 月
              </option>
            ))}
          </SelectField>
        </div>
      )}
    </Field>
  );
}
