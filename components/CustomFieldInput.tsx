"use client";

import { CustomField } from "@/types";

type CustomFieldValue = string | number | boolean | null | undefined;

interface CustomFieldInputProps {
  field: CustomField;
  value?: CustomFieldValue;
  onChange: (value: CustomFieldValue) => void;
  disabled?: boolean;
}

export function CustomFieldInput({
  field,
  value,
  onChange,
  disabled = false,
}: CustomFieldInputProps) {
  const baseClassName =
    "w-full bg-theme-input border border-theme rounded-2xl px-4 py-3 text-theme-primary placeholder:text-theme-secondary focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 disabled:opacity-50 disabled:cursor-not-allowed";
  const inputValue = typeof value === "string" || typeof value === "number" ? value : "";

  const label = (
    <label className="block text-sm font-semibold text-theme-primary mb-2">
      {field.display_name}
      {field.is_required && <span className="text-red-400"> *</span>}
      {field.description && (
        <span className="ml-2 text-xs text-theme-secondary" title={field.description}>
          ℹ️
        </span>
      )}
    </label>
  );

  switch (field.field_type) {
    case "text":
      return (
        <div>
          {label}
          <input
            type="text"
            value={inputValue}
            onChange={(e) => onChange(e.target.value || null)}
            placeholder={field.default_value || ""}
            disabled={disabled}
            required={field.is_required}
            className={baseClassName}
          />
        </div>
      );

    case "textarea":
      return (
        <div>
          {label}
          <textarea
            value={inputValue}
            onChange={(e) => onChange(e.target.value || null)}
            placeholder={field.default_value || ""}
            disabled={disabled}
            required={field.is_required}
            className={`${baseClassName} resize-none h-24`}
          />
        </div>
      );

    case "number":
      return (
        <div>
          {label}
          <input
            type="number"
            value={inputValue}
            onChange={(e) => onChange(e.target.value ? parseFloat(e.target.value) : null)}
            placeholder={field.default_value || ""}
            disabled={disabled}
            required={field.is_required}
            className={baseClassName}
          />
        </div>
      );

    case "currency":
      return (
        <div>
          {label}
          <div className="flex items-center gap-2">
            <span className="text-theme-secondary">$</span>
            <input
              type="number"
              step="0.01"
              value={inputValue}
              onChange={(e) => onChange(e.target.value ? parseFloat(e.target.value) : null)}
              placeholder={field.default_value || "0.00"}
              disabled={disabled}
              required={field.is_required}
              className={baseClassName}
            />
          </div>
        </div>
      );

    case "date":
      return (
        <div>
          {label}
          <input
            type="date"
            value={typeof value === "string" ? value.split("T")[0] : ""}
            onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)}
            disabled={disabled}
            required={field.is_required}
            className={baseClassName}
          />
        </div>
      );

    case "select":
      return (
        <div>
          {label}
          <select
            value={inputValue}
            onChange={(e) => onChange(e.target.value || null)}
            disabled={disabled}
            required={field.is_required}
            className={baseClassName}
          >
            <option value="">Select {field.display_name.toLowerCase()}...</option>
            {(field.select_options || []).map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      );

    case "checkbox":
      return (
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id={field.id}
            checked={Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
            disabled={disabled}
            className="w-4 h-4 rounded border border-theme bg-theme-input text-cyan-400 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <label htmlFor={field.id} className="text-sm font-medium text-theme-primary">
            {field.display_name}
            {field.is_required && <span className="text-red-400"> *</span>}
          </label>
        </div>
      );

    default:
      return (
        <div>
          {label}
          <input
            type="text"
            value={inputValue}
            onChange={(e) => onChange(e.target.value || null)}
            disabled={disabled}
            required={field.is_required}
            className={baseClassName}
          />
        </div>
      );
  }
}

export function renderCustomFieldValue(field: CustomField, value: unknown): string {
  if (value === undefined || value === null) {
    return "—";
  }

  switch (field.field_type) {
    case "currency":
      return `$${Number.parseFloat(String(value)).toFixed(2)}`;
    case "checkbox":
      return value ? "Yes" : "No";
    case "date":
      return new Date(
        typeof value === "string" || typeof value === "number"
          ? value
          : value === true
            ? 1
            : 0
      ).toLocaleDateString();
    case "number":
      return Number.parseFloat(String(value)).toString();
    case "select":
    case "text":
    case "textarea":
    default:
      return String(value);
  }
}
