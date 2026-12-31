"use client";
import React from "react";
import type { FirePanelEntry } from "./extraTabsTypes";

export function FireSystemsTab({ panels, onAdd }: { panels: FirePanelEntry[]; onAdd?: () => void }) {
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
      {panels.map((p) => (
        <div key={p.id} className="rounded-xl border p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">{p.panelName}</h3>
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs text-indigo-800">{p.status}</span>
          </div>
          <p className="mt-1 text-sm text-slate-600">المنطقة: {p.loopOrZone}</p>
          <p className="mt-1 text-xs text-slate-500">الصيانة القادمة: {p.nextServiceDate}</p>
        </div>
      ))}
    </div>
  );
}
