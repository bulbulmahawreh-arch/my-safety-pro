"use client";
import React from "react";
import type { TrainingEntry } from "./extraTabsTypes";

export function TrainingsTab({ sessions, onAdd }: { sessions: TrainingEntry[]; onAdd?: () => void }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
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
