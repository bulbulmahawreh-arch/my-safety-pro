'use client';

import React from 'react';
import type { AuditEntry } from '../../lib/recordGovernance';

interface AuditBadgeListProps {
  updatedAt?: string;
  updatedBy?: string;
  auditLog?: AuditEntry[];
}

export function AuditBadgeList({ updatedAt, updatedBy, auditLog }: AuditBadgeListProps) {
  const entries = Array.isArray(auditLog) ? auditLog.slice(0, 5) : [];

  if (!updatedAt && entries.length === 0) {
    return null;
  }

  return (
    <div dir="rtl" className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-slate-900">سجل التدقيق والحوكمة</span>
        {updatedBy && (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
            آخر تحديث: {updatedBy}
          </span>
        )}
      </div>

      {updatedAt && (
        <div className="mb-2 text-[11px] text-slate-500 tabular-nums">
          الطابع الزمني: {updatedAt}
        </div>
      )}

      {entries.length > 0 && (
        <ul className="space-y-1">
          {entries.map((item, idx) => (
            <li
              key={`${item.at}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px]"
            >
              <span className="font-semibold text-slate-800">
                {item.action === 'create' ? 'إنشاء' : 'تحديث'} — {item.summary}
              </span>
              <span className="text-slate-500 tabular-nums">
                {item.actor} • {item.at}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}