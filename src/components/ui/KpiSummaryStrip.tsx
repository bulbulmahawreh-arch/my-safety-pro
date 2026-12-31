'use client';

import React from 'react';

export interface KpiSummaryItem {
  key: string;
  label: string;
  value: number;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
  hint?: string;
}

interface KpiSummaryStripProps {
  items: KpiSummaryItem[];
  activeKey: string;
  onSelect: (key: string) => void;
}

const TONE_CLASSES: Record<NonNullable<KpiSummaryItem['tone']>, string> = {
  neutral: 'border-slate-200 bg-white text-slate-900',
  success: 'border-emerald-200 bg-emerald-50/70 text-emerald-950',
  warning: 'border-amber-200 bg-amber-50/70 text-amber-950',
  danger: 'border-rose-200 bg-rose-50/70 text-rose-950',
  info: 'border-sky-200 bg-sky-50/70 text-sky-950',
};

export function KpiSummaryStrip({ items, activeKey, onSelect }: KpiSummaryStripProps) {
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4" dir="rtl">
      {items.map((item) => {
        const isSelected = activeKey === item.key;
        const toneClass = TONE_CLASSES[item.tone ?? 'neutral'];

        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(isSelected && item.key !== 'ALL' ? 'ALL' : item.key)}
            className={`group rounded-2xl border p-3.5 text-right transition-all ${toneClass} ${
              isSelected
                ? 'ring-2 ring-sky-500 border-sky-400 shadow-sm'
                : 'hover:-translate-y-0.5 hover:shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold opacity-80">{item.label}</span>
              {isSelected && item.key !== 'ALL' && (
                <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  مُفعّل
                </span>
              )}
            </div>
            <div className="mt-1.5 text-2xl font-extrabold tabular-nums">{item.value}</div>
            {item.hint && <div className="mt-1 text-[11px] opacity-70">{item.hint}</div>}
          </button>
        );
      })}
    </div>
  );
}