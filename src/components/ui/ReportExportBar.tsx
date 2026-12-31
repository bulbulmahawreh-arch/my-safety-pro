'use client';

import React, { useState } from 'react';

interface ReportExportBarProps {
  title: string;
  count: number;
  filePrefix: string;
  onExport: () => void;
  extraNote?: string;
}

export function ReportExportBar({
  title,
  count,
  filePrefix,
  onExport,
  extraNote,
}: ReportExportBarProps) {
  const [lastExportedAt, setLastExportedAt] = useState<string | null>(null);

  const handleClick = () => {
    onExport();
    const nowLabel = new Date().toLocaleTimeString('ar-JO', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLastExportedAt(nowLabel);
  };

  return (
    <div
      dir="rtl"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 print:border-slate-300 print:bg-white"
    >
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
        <span className="font-bold text-slate-900">{title}</span>
        <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-sky-700 ring-1 ring-slate-200 tabular-nums">
          {count} سجل
        </span>
        {extraNote && <span className="text-slate-500">• {extraNote}</span>}
        {lastExportedAt && (
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700 ring-1 ring-emerald-200">
            آخر تصدير: {lastExportedAt}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleClick}
          disabled={count === 0}
          className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          تصدير CSV ({filePrefix})
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 print:hidden"
        >
          طباعة
        </button>
      </div>
    </div>
  );
}