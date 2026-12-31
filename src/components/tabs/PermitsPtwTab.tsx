"use client";
import React from "react";
import type { PermitToWorkEntry } from "./extraTabsPhaseTwoTypes";

export function PermitsPtwTab({ permits, onAdd }: { permits: PermitToWorkEntry[]; onAdd?: () => void }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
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
