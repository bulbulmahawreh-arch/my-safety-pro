'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileDown,
  FileText,
  PlusCircle,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { SafetyRecord, SeverityLevel, RecordStatus } from '../../types/safety';
import { calculateRiskScore, generateReferenceCode, sanitizeText } from '../../lib/safety-engine';
import { exportSafetyRecordsToCsv, exportPrintablePdfReport } from '../../lib/export-reports';

interface SafetyRecordsTabProps {
  records: SafetyRecord[];
  onAddRecord: (record: SafetyRecord) => Promise<void>;
  onUpdateStatus: (id: string, status: RecordStatus) => Promise<void>;
  onDeleteRecord: (id: string) => Promise<void>;
  piUsername?: string;
}

const SEVERITY_BADGES: Record<SeverityLevel, string> = {
  Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Medium: 'bg-amber-50 text-amber-800 border-amber-200',
  High: 'bg-orange-50 text-orange-800 border-orange-200',
  Critical: 'bg-rose-50 text-rose-700 border-rose-200',
};

const SEVERITY_LABELS: Record<SeverityLevel, string> = {
  Low: 'منخفض (Low)',
  Medium: 'متوسط (Medium)',
  High: 'عالي (High)',
  Critical: 'حرج (Critical)',
};

export default function SafetyRecordsTab({
  records,
  onAddRecord,
  onUpdateStatus,
  onDeleteRecord,
  piUsername,
}: SafetyRecordsTabProps) {
  const [zoneName, setZoneName] = useState('');
  const [hazardTitle, setHazardTitle] = useState('');
  const [likelihood, setLikelihood] = useState(3);
  const [consequence, setConsequence] = useState(3);
  const [status, setStatus] = useState<RecordStatus>('Open');
  const [correctiveAction, setCorrectiveAction] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | RecordStatus>('ALL');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | SeverityLevel>('ALL');

  const matrix = calculateRiskScore(likelihood, consequence);

  const stats = useMemo(() => {
    return {
      total: records.length,
      open: records.filter((r) => r.status === 'Open').length,
      inProgress: records.filter((r) => r.status === 'In Progress').length,
      highCritical: records.filter((r) => r.severity === 'High' || r.severity === 'Critical').length,
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const matchesSeverity = severityFilter === 'ALL' || item.severity === severityFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.referenceCode.toLowerCase().includes(q) ||
        item.zoneName.toLowerCase().includes(q) ||
        item.hazardTitle.toLowerCase().includes(q) ||
        item.correctiveAction.toLowerCase().includes(q);
      return matchesStatus && matchesSeverity && matchesQuery;
    });
  }, [records, searchQuery, statusFilter, severityFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneName.trim() || !hazardTitle.trim()) return;

    setSubmitting(true);
    try {
      const newRecord: SafetyRecord = {
        id: `rec-${Date.now()}`,
        createdAt: new Date().toISOString().slice(0, 10),
        referenceCode: generateReferenceCode('SAF'),
        zoneName: sanitizeText(zoneName),
        hazardTitle: sanitizeText(hazardTitle),
        severity: matrix.rating,
        status,
        correctiveAction: sanitizeText(correctiveAction),
        piAuthRef: piUsername,
      };
      await onAddRecord(newRecord);
      setZoneName('');
      setHazardTitle('');
      setCorrectiveAction('');
      setLikelihood(3);
      setConsequence(3);
      setStatus('Open');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    exportSafetyRecordsToCsv(filteredRecords);
  };

  const handleExportPdf = () => {
    exportPrintablePdfReport(
      'تقرير سجلات السلامة وتقييم المخاطر',
      `إجمالي السجلات المعروضة: ${filteredRecords.length}`,
      ['الرمز المرجعي', 'التاريخ', 'المنطقة / القسم', 'الخطر المرصود', 'درجة الخطورة', 'الحالة', 'الإجراء التصحيحي'],
      filteredRecords.map((r) => [
        r.referenceCode,
        r.createdAt,
        r.zoneName,
        r.hazardTitle,
        r.severity,
        r.status,
        r.correctiveAction || '-',
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">سجل المخاطر والتفتيش الميداني</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            رصد الملاحظات، حساب مصفوفة المخاطر تلقائياً، متابعة الإغلاق، وتصدير التقارير
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition"
          >
            <FileDown className="w-4 h-4" />
            تصدير CSV ({filteredRecords.length})
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-slate-800 text-white hover:bg-slate-900 transition"
          >
            <FileText className="w-4 h-4" />
            طباعة / PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">إجمالي السجلات</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700">
            <ShieldAlert className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">مفتوحة (Open)</p>
            <p className="text-2xl font-extrabold text-rose-600 mt-1">{stats.open}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">قيد المعالجة</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">{stats.inProgress}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">عالية / حرجة</p>
            <p className="text-2xl font-extrabold text-orange-600 mt-1">{stats.highCritical}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-orange-50 text-orange-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <PlusCircle className="w-5 h-5 text-blue-600" />
          <h3 className="text-base font-bold text-slate-900">إضافة ملاحظة / سجل تفتيش جديد</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">المنطقة / القسم *</label>
            <input
              type="text"
              required
              value={zoneName}
              onChange={(e) => setZoneName(e.target.value)}
              placeholder="مثال: منطقة التعبئة - خط 2"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">وصف الخطر / الملاحظة *</label>
            <input
              type="text"
              required
              value={hazardTitle}
              onChange={(e) => setHazardTitle(e.target.value)}
              placeholder="مثال: كابل كهربائي مكشوف في ممر الحركة"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">الحالة</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as RecordStatus)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:border-blue-500 focus:outline-none"
            >
              <option value="Open">مفتوح (Open)</option>
              <option value="In Progress">قيد المعالجة (In Progress)</option>
              <option value="Closed">مغلق (Closed)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">الاحتمالية (1 - 5)</label>
            <input
              type="number"
              min={1}
              max={5}
              value={likelihood}
              onChange={(e) => setLikelihood(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">الأثر / الخطورة (1 - 5)</label>
            <input
              type="number"
              min={1}
              max={5}
              value={consequence}
              onChange={(e) => setConsequence(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-col justify-end">
            <div className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 text-sm flex items-center justify-between">
              <span className="text-slate-600 text-xs font-semibold">تقييم المصفوفة:</span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${SEVERITY_BADGES[matrix.rating]}`}>
                {matrix.score}/25 — {SEVERITY_LABELS[matrix.rating]}
              </span>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">الإجراء التصحيحي المقترح</label>
            <input
              type="text"
              value={correctiveAction}
              onChange={(e) => setCorrectiveAction(e.target.value)}
              placeholder="تحديد الإجراء الوقائي أو التصحيحي المطلوب"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-2.5 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition shadow-sm"
            >
              {submitting ? 'جاري الحفظ...' : 'إضافة سجل سلامة'}
            </button>
          </div>
        </div>
      </form>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث سريع (الرمز، المنطقة، الوصف، أو الإجراء)..."
            className="w-full rounded-xl border border-slate-300 pr-10 pl-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | RecordStatus)}
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:border-blue-500 focus:outline-none"
        >
          <option value="ALL">فلترة حسب الحالة: كل الحالات</option>
          <option value="Open">مفتوحة (Open)</option>
          <option value="In Progress">قيد المعالجة (In Progress)</option>
          <option value="Closed">مغلقة (Closed)</option>
        </select>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as 'ALL' | SeverityLevel)}
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:border-blue-500 focus:outline-none"
        >
          <option value="ALL">فلترة حسب مستوى الخطورة: كل المستويات</option>
          <option value="Critical">حرج (Critical)</option>
          <option value="High">عالي (High)</option>
          <option value="Medium">متوسط (Medium)</option>
          <option value="Low">منخفض (Low)</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-right">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
            <tr>
              <th className="py-3.5 px-4 whitespace-nowrap">الرمز</th>
              <th className="py-3.5 px-4 whitespace-nowrap">التاريخ</th>
              <th className="py-3.5 px-4 whitespace-nowrap">المنطقة / القسم</th>
              <th className="py-3.5 px-4">الخطر / الملاحظة</th>
              <th className="py-3.5 px-4 whitespace-nowrap">الخطورة</th>
              <th className="py-3.5 px-4 whitespace-nowrap">الحالة</th>
              <th className="py-3.5 px-4">الإجراء التصحيحي</th>
              <th className="py-3.5 px-4 whitespace-nowrap">إجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-500">
                  لا توجد سجلات مطابقة لمعايير البحث الحالية.
                </td>
              </tr>
            ) : (
              filteredRecords.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                    {item.referenceCode}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">{item.createdAt}</td>
                  <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">{item.zoneName}</td>
                  <td className="py-3 px-4 text-slate-800">{item.hazardTitle}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold border ${
                        SEVERITY_BADGES[item.severity]
                      }`}
                    >
                      {item.severity}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <select
                      value={item.status}
                      onChange={(e) => onUpdateStatus(item.id, e.target.value as RecordStatus)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{item.correctiveAction || '-'}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(item.id)}
                      title="حذف السجل"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
