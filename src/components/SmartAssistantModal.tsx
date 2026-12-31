'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  inspectExtraTabMetrics,
  repairCorruptedExtraTabKeys,
  runSmartWorkspaceDiagnostics,
  type ExtraTabDomainMetric,
  type SmartAssistantReport,
} from '../services/smartAssistantService';

interface SmartAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  workspaceId?: string | null;
  onAfterRepair?: () => void;
}

const DOMAIN_LABELS_AR: Record<ExtraTabDomainMetric['domain'], string> = {
  inspections: 'التفتيش الميداني',
  clinic_fefo: 'العيادة (FEFO)',
  fire_systems: 'أنظمة الإنذار والإطفاء',
  fleet_safety: 'سلامة الأسطول',
  trainings: 'التدريب',
  permits_ptw: 'تصاريح العمل (PTW)',
  ppe_uniforms: 'مهمات الوقاية والزي',
  emergency_drills: 'تمارين الطوارئ',
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function SmartAssistantModal({
  isOpen,
  onClose,
  workspaceId,
  onAfterRepair,
}: SmartAssistantModalProps) {
  const [report, setReport] = useState<SmartAssistantReport | null>(null);
  const [metrics, setMetrics] = useState<ExtraTabDomainMetric[]>([]);
  const [repairNotice, setRepairNotice] = useState<string | null>(null);

  const runScan = useCallback(() => {
    setReport(runSmartWorkspaceDiagnostics(workspaceId));
    setMetrics(inspectExtraTabMetrics(workspaceId));
  }, [workspaceId]);

  useEffect(() => {
    if (!isOpen) return;
    setRepairNotice(null);
    runScan();
  }, [isOpen, runScan]);

  if (!isOpen) return null;

  const totalBytes = metrics.reduce((sum, item) => sum + item.bytes, 0);
  const emptyCount = metrics.filter((item) => item.isEmpty).length;
  const corruptCount = metrics.filter((item) => !item.parseOk).length;

  const handleRepair = () => {
    const result = repairCorruptedExtraTabKeys(workspaceId);
    if (result.repairedKeys.length > 0) {
      setRepairNotice(`تم إصلاح وإزالة ${result.repairedKeys.length} مفتاح تالف.`);
      onAfterRepair?.();
    } else {
      setRepairNotice('لا توجد مفاتيح تالفة تحتاج إلى إصلاح.');
    }
    runScan();
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="المعالج الذكي للتشخيص"
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white">المعالج الذكي للتشخيص والصيانة</h2>
            <p className="text-xs text-slate-400">
              النطاق: <span className="font-mono text-slate-200">{report?.workspaceId ?? 'default'}</span> ·{' '}
              {report?.syncEligible ? 'مؤهل للمزامنة السحابية' : 'حفظ محلي فقط'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={runScan}
              className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
            >
              إعادة فحص
            </button>
            <button
              type="button"
              onClick={handleRepair}
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500"
            >
              إصلاح المفاتيح التالفة
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              إغلاق
            </button>
          </div>
        </div>

        {repairNotice && (
          <div className="mt-4 rounded-xl border border-emerald-700/60 bg-emerald-950/50 px-4 py-2.5 text-xs text-emerald-200">
            {repairNotice}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-xs text-slate-400">إجمالي حجم التخزين</div>
            <div className="mt-1 text-base font-bold text-sky-300">{formatBytes(totalBytes)}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-xs text-slate-400">التبويبات الفارغة</div>
            <div className="mt-1 text-base font-bold text-amber-300">{emptyCount} / {metrics.length}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-xs text-slate-400">المفاتيح التالفة</div>
            <div className="mt-1 text-base font-bold text-rose-300">{corruptCount}</div>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="mb-2 text-sm font-semibold text-slate-200">الملاحظات والتنبيهات</h3>
          {!report || report.issues.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-xs text-emerald-300">
              لا توجد ملاحظات حرجة أو تحذيرات في مساحة العمل الحالية.
            </div>
          ) : (
            <div className="space-y-2">
              {report.issues.map((issue) => (
                <div
                  key={issue.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{issue.titleAr}</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-amber-300">
                      {issue.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-300">{issue.detailAr}</p>
                  <p className="mt-1 text-slate-400">الإجراء المقترح: {issue.suggestedActionAr}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950 text-slate-400">
              <tr>
                <th className="px-3 py-2.5">التبويب</th>
                <th className="px-3 py-2.5">الحالة</th>
                <th className="px-3 py-2.5">السجلات</th>
                <th className="px-3 py-2.5">الحجم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 bg-slate-900/60">
              {metrics.map((item) => (
                <tr key={item.domain}>
                  <td className="px-3 py-2 font-medium text-slate-100">
                    {DOMAIN_LABELS_AR[item.domain]}
                  </td>
                  <td className="px-3 py-2">
                    {!item.parseOk ? (
                      <span className="text-rose-400">تالف</span>
                    ) : item.isEmpty ? (
                      <span className="text-amber-300">فارغ</span>
                    ) : (
                      <span className="text-emerald-300">سليم</span>
                    )}
                  </td>
                  <td className="px-3 py-2 font-mono text-slate-200">
                    {item.recordCount === null ? '—' : item.recordCount}
                  </td>
                  <td className="px-3 py-2 font-mono text-slate-300">
                    {formatBytes(item.bytes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}