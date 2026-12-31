"use client";
import React, { useMemo } from "react";
import type { ClinicFefoItem } from "./extraTabsTypes";

export function ClinicFefoTab({ items }: { items: ClinicFefoItem[] }) {
  const sorted = useMemo(
    () => [...items].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)),
    [items]
  );
  const isNearExpiry = (d: string) => (new Date(d).getTime() - Date.now()) / 86400000 <= 30;

  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full text-right text-sm">
        <thead className="bg-slate-50">
          <tr><th className="p-3">المادة</th><th className="p-3">التشغيلة</th><th className="p-3">الانتهاء (FEFO)</th><th className="p-3">الكمية</th><th className="p-3">آخر صرف</th></tr>
        </thead>
        <tbody>
          {sorted.map((it) => (
            <tr key={it.id} className={`border-t ${isNearExpiry(it.expiryDate) ? "bg-amber-50" : ""}`}>
              <td className="p-3 font-medium">{it.itemName}</td><td className="p-3 font-mono">{it.batchCode}</td>
              <td className="p-3">{it.expiryDate}</td><td className="p-3">{it.quantity}</td><td className="p-3">{it.lastDispensedTo ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
