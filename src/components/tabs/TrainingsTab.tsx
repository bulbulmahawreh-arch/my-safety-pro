"use client";
import React from "react";
import type { TrainingEntry } from "./extraTabsTypes";

export function TrainingsTab({ sessions, onAdd }: { sessions: TrainingEntry[]; onAdd?: () => void }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      {onAdd && (
        <div className="flex items-center justify-end border-b bg-slate-50/70 px-3 py-2">
          <button
            type="button"
            onClick={onAdd}
            className="rounded-lg border border-emerald-500/40 bg-emerald-950/70 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-900/70"
          >
            + إضافة سجل
          </button>
        </div>
      )}
      <table className="w-full text-right text-sm">
        <thead className="bg-slate-50">
          <tr><th className="p-3">الدورة</th><th className="p-3">الحضور</th><th className="p-3">تاريخ التنفيذ</th><th className="p-3">التجديد</th></tr>
        </thead>
        <tbody>
          {sessions.map((s) => (
            <tr key={s.id} className="border-t">
              <td className="p-3 font-medium">{s.courseTitle}</td><td className="p-3">{s.attendeesCount}</td>
              <td className="p-3">{s.completedDate}</td><td className="p-3">{s.renewalDate}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
