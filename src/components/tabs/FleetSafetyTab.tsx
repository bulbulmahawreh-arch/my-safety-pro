"use client";
import React from "react";
import type { FleetEntry } from "./extraTabsTypes";

export function FleetSafetyTab({ vehicles, onAdd }: { vehicles: FleetEntry[]; onAdd?: () => void }) {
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
          <tr><th className="p-3">الرقم</th><th className="p-3">المركبة</th><th className="p-3">انتهاء الترخيص</th><th className="p-3">الجاهزية</th></tr>
        </thead>
        <tbody>
          {vehicles.map((v) => (
            <tr key={v.id} className="border-t">
              <td className="p-3 font-mono">{v.plateOrCode}</td><td className="p-3">{v.vehicleModel}</td>
              <td className="p-3">{v.registrationExpiry}</td>
              <td className="p-3">{v.ready ? "جاهزة" : "متوقفة"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
