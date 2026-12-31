"use client";
import React from "react";
import type { PermitToWorkEntry } from "./extraTabsPhaseTwoTypes";

export function PermitsPtwTab({ permits, onAdd }: { permits: PermitToWorkEntry[]; onAdd?: () => void }) {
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
          <tr>
            <th className="p-3">رقم التصريح</th>
            <th className="p-3">النوع</th>
            <th className="p-3">المنطقة</th>
            <th className="p-3">الجهة المنفذة</th>
            <th className="p-3">الحالة</th>
            <th className="p-3">الانتهاء</th>
          </tr>
        </thead>
        <tbody>
          {permits.map((p) => (
            <tr key={p.id} className="border-t">
              <td className="p-3 font-mono">{p.id}</td>
              <td className="p-3">{p.permitType}</td>
              <td className="p-3">{p.zone}</td>
              <td className="p-3">{p.contractorOrTeam}</td>
              <td className="p-3">{p.status}</td>
              <td className="p-3">{p.expiresAt}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
