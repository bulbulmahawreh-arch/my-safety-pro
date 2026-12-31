'use client';

import React from 'react';

interface PrintReportHeaderProps {
  facilityName?: string;
  reportTitle: string;
  recordCount: number;
}

export function PrintReportHeader({
  facilityName = 'الشركة التجارية للمواد الأساسية — مجموعة شعبان',
  reportTitle,
  recordCount,
}: PrintReportHeaderProps) {
  const printedAt = new Date().toLocaleString('ar-JO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      dir="rtl"
      className="mb-4 hidden border-b-2 border-slate-800 pb-3 text-slate-900 print:block"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-base font-extrabold">{facilityName}</div>
          <div className="text-sm font-semibold text-slate-700">{reportTitle}</div>
        </div>
        <div className="text-left text-xs text-slate-600 tabular-nums">
          <div>عدد السجلات: {recordCount}</div>
          <div>تاريخ الطباعة: {printedAt}</div>
        </div>
      </div>
    </div>
  );
}