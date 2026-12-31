"use client";
import React, { useMemo } from "react";
import type { PermitToWorkEntry } from "./extraTabsPhaseTwoTypes";

interface Props {
  permits: PermitToWorkEntry[];
  onAdd?: () => void;
  onEdit?: (item: PermitToWorkEntry) => void;
  onDelete?: (id: string) => void;
}

export function PermitsPtwTab({ permits, onAdd, onEdit, onDelete }: Props) {
  const stats = useMemo(() => {
    const total = permits.length;
    const positive = permits.filter((item) => item.status.toLowerCase() === 'approved' || item.status.toLowerCase() === 'active').length;
    const secondary = Math.max(0, total - positive);
    const nextDate = permits.map((item) => item.expiresAt).filter(Boolean).sort()[0] || "-";
    return { total, positive, secondary, nextDate };
  }, [permits]);

  return (
    <div className="space-y-4">
      <div className="kpi-grid records-kpi-grid grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 kpi-card px-3 py-2">
          <div className="text-xs text-slate-500">التصاريح</div>
          <div className="mt-0.5 text-lg font-bold text-slate-900">{stats.total}</div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 kpi-card px-3 py-2">
          <div className="text-xs text-emerald-700">معتمدة/نشطة</div>
          <div className="mt-0.5 text-lg font-bold text-emerald-900">{stats.positive}</div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 kpi-card px-3 py-2">
          <div className="text-xs text-amber-700">معلقة/منتهية</div>
          <div className="mt-0.5 text-lg font-bold text-amber-900">{stats.secondary}</div>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 kpi-card px-3 py-2">
          <div className="text-xs text-indigo-700">أقرب انتهاء</div>
          <div className="mt-0.5 text-sm font-semibold text-indigo-900">{stats.nextDate}</div>
        </div>
      </div>

      {onAdd && (
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onAdd}
            className="rounded-lg border border-emerald-500/40 bg-emerald-950/70 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-900/70"
          >
            + إضافة سجل
          </button>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {permits.map((item) => (
          <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-900">{item.permitType}</h3>
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-800">
                {item.status}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-slate-600">المنطقة: {item.zone} - الجهة: {item.contractorOrTeam}</p>
            <p className="mt-1 text-xs text-slate-500">ينتهي في: {item.expiresAt}</p>
            {(onEdit || onDelete) && (
              <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                {onEdit && (
                  <button type="button" onClick={() => onEdit(item)} className="rounded-md border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50">
                    تعديل
                  </button>
                )}
                {onDelete && (
                  <button type="button" onClick={() => onDelete(item.id)} className="rounded-md border border-rose-200 px-2.5 py-1 text-xs text-rose-700 hover:bg-rose-50">
                    حذف
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}