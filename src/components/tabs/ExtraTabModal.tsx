import { AuditBadgeList } from '../ui/AuditBadgeList';
import type { AuditEntry } from '../../lib/recordGovernance';
"use client";

import React, { useEffect, useState } from "react";

export type ExtraModalFieldType = "text" | "number" | "date" | "select" | "checkbox";

export interface ExtraModalField {
  key: string;
  label: string;
  type: ExtraModalFieldType;
  required?: boolean;
  placeholder?: string;
  options?: string[];
}

export interface ExtraTabModalProps {
  open: boolean;
  mode: "add" | "edit";
  title: string;
  fields: ExtraModalField[];
  initialValues: Record<string, any>;
  onClose: () => void;
  onSave: (values: Record<string, any>) => void;
}

export function ExtraTabModal({
  open,
  mode,
  title,
  fields,
  initialValues,
  onClose,
  onSave,
}: ExtraTabModalProps) {
  const [values, setValues] = useState<Record<string, any>>(initialValues);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValues(initialValues);
    }
  }, [open, initialValues]);

  if (!open) return null;

  const handleChange = (key: string, value: any) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hasAnyValue = Object.values(values ?? {}).some((v) => String(v ?? '').trim() !== '');
    if (!hasAnyValue) {
      setFormError('يرجى إدخال بيانات السجل قبل الحفظ.');
      return;
    }
    const issueRaw = String(values.issueDate ?? values.startDate ?? values.date ?? '').trim();
    const expiryRaw = String(values.expiryDate ?? values.endDate ?? values.dueDate ?? '').trim();
    if (issueRaw && expiryRaw && Date.parse(expiryRaw) < Date.parse(issueRaw)) {
      setFormError('تاريخ الانتهاء لا يمكن أن يسبق تاريخ الإصدار.');
      return;
    }
    setFormError(null);
    onSave(values);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-slate-900">
            {mode === "add" ? `إضافة سجل: ${title}` : `تعديل سجل: ${title}`}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        {mode === 'edit' && (
          <div className="px-5 pt-4">
            <AuditBadgeList
              updatedAt={String(values?.updatedAt ?? initialValues?.updatedAt ?? '')}
              updatedBy={String(values?.updatedBy ?? initialValues?.updatedBy ?? '')}
              auditLog={Array.isArray(values?.auditLog) ? (values.auditLog as AuditEntry[]) : Array.isArray(initialValues?.auditLog) ? (initialValues.auditLog as AuditEntry[]) : []}
            />
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
        {formError && <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{formError}</div>}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {fields.map((field) => {
              const val = values[field.key];
              if (field.type === "checkbox") {
                return (
                  <label
                    key={field.key}
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 sm:col-span-2"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(val)}
                      onChange={(e) => handleChange(field.key, e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    <span className="text-sm font-medium text-slate-700">{field.label}</span>
                  </label>
                );
              }

              return (
                <div key={field.key} className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {field.label}
                  </label>
                  {field.type === "select" ? (
                    <select
                      value={val ?? ""}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      required={field.required}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      {(field.options ?? []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.type}
                      value={val ?? ""}
                      required={field.required}
                      placeholder={field.placeholder}
                      onChange={(e) =>
                        handleChange(
                          field.key,
                          field.type === "number" ? Number(e.target.value) : e.target.value
                        )
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-5 py-2 text-sm font-semibold text-white"
            >
              {mode === "add" ? "حفظ وإضافة" : "حفظ التعديلات"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
