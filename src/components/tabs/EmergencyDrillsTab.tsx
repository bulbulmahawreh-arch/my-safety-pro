"use client";
import React from "react";
import type { EmergencyDrillEntry } from "./extraTabsPhaseTwoTypes";

export function EmergencyDrillsTab({ drills, onAdd }: { drills: EmergencyDrillEntry[]; onAdd?: () => void }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {onAdd && (
        <div className="mb-3 flex items-center justify-end">
          <button
            type="button"
            onClick={onAdd}
            className="rounded-lg border border-emerald-500/40 bg-emerald-950/70 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-900/70"
          >
            + إضافة سجل
          </button>
        </div>
      )}
      {drills.map((d) => (
        <div key={d.id} className="rounded-xl border p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">{d.siteName}</h3>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs text-amber-900">
              {d.drillType}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">نقطة التجمع: {d.assemblyPoint}</p>
          <p className="mt-1 text-xs text-slate-500">
            التاريخ: {d.drillDate} — المدة: {d.durationMinutes} دقيقة
          </p>
        </div>
      ))}
    </div>
  );
}
