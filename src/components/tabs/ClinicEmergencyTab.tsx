'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  FileDown,
  FileText,
  HeartPulse,
  PlusCircle,
  Search,
  Siren,
  Trash2,
} from 'lucide-react';
import { ClinicEmergencyEntry, ClinicCaseType, ClinicStatus } from '../../types/safety';
import { generateReferenceCode, sanitizeText } from '../../lib/safety-engine';
import { exportClinicLogsToCsv, exportPrintablePdfReport } from '../../lib/export-reports';

interface ClinicEmergencyTabProps {
  logs: ClinicEmergencyEntry[];
  onAddLog: (entry: ClinicEmergencyEntry) => Promise<void>;
  onUpdateStatus: (id: string, status: ClinicStatus) => Promise<void>;
  onDeleteLog: (id: string) => Promise<void>;
  piUsername?: string;
}

const STATUS_BADGES: Record<ClinicStatus, string> = {
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Follow-up': 'bg-amber-50 text-amber-800 border-amber-200',
  Escalated: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function ClinicEmergencyTab({
  logs,
  onAddLog,
  onUpdateStatus,
  onDeleteLog,
  piUsername,
}: ClinicEmergencyTabProps) {
  const [incidentType, setIncidentType] = useState<ClinicCaseType>('First Aid');
  const [locationZone, setLocationZone] = useState('');
  const [summary, setSummary] = useState('');
  const [firstAidGiven, setFirstAidGiven] = useState('');
  const [status, setStatus] = useState<ClinicStatus>('Resolved');
  const [submitting, setSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | ClinicCaseType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ClinicStatus>('ALL');

  const stats = useMemo(() => {
    return {
      total: logs.length,
      firstAid: logs.filter((l) => l.incidentType === 'First Aid').length,
      followUp: logs.filter((l) => l.status === 'Follow-up' || l.status === 'Escalated').length,
      drills: logs.filter((l) => l.incidentType === 'Emergency Drill').length,
    };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((item) => {
      const matchesType = typeFilter === 'ALL' || item.incidentType === typeFilter;
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.caseCode.toLowerCase().includes(q) ||
        item.locationZone.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.firstAidGiven.toLowerCase().includes(q);
      return matchesType && matchesStatus && matchesQuery;
    });
  }, [logs, searchQuery, typeFilter, statusFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locationZone.trim() || !summary.trim()) return;

    setSubmitting(true);
    try {
      const entry: ClinicEmergencyEntry = {
        id: `cln-${Date.now()}`,
        createdAt: new Date().toISOString().slice(0, 10),
        caseCode: generateReferenceCode('CLN'),
        incidentType,
        locationZone: sanitizeText(locationZone),
        summary: sanitizeText(summary),
        firstAidGiven: sanitizeText(firstAidGiven),
        status,
        piAuthRef: piUsername,
      };
      await onAddLog(entry);
      setLocationZone('');
      setSummary('');
      setFirstAidGiven('');
      setStatus('Resolved');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    exportClinicLogsToCsv(filteredLogs);
  };

  const handleExportPdf = () => {
    exportPrintablePdfReport(
      'تقرير العيادة والطوارئ والإسعافات الأولية',
      `إجمالي الحالات المعروضة: ${filteredLogs.length}`,
      ['رمز الحالة', 'التاريخ', 'النوع', 'الموقع', 'الملخص', 'الإسعاف المقدم', 'الحالة'],
      filteredLogs.map((l) => [
        l.caseCode,
        l.createdAt,
        l.incidentType,
        l.locationZone,
        l.summary,
        l.firstAidGiven || '-',
        l.status,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">تبويب العيادة والطوارئ</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            متابعة حالات الإسعاف الأولي، تمارين الإخلاء والطوارئ، وجاهزية مستلزمات العيادة
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition"
          >
            <FileDown className="w-4 h-4" />
            تصدير CSV ({filteredLogs.length})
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
            <Activity className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">حالات إسعاف أولي</p>
            <p className="text-2xl font-extrabold text-rose-600 mt-1">{stats.firstAid}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
            <HeartPulse className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">تحتاج متابعة / تصعيد</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">{stats.followUp}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <AlertCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">تمارين الطوارئ</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">{stats.drills}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <Siren className="w-6 h-6" />
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <PlusCircle className="w-5 h-5 text-rose-600" />
          <h3 className="text-base font-bold text-slate-900">تسجيل بلاغ عيادة أو تمرين طوارئ</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">نوع الحالة / البلاغ</label>
            <select
              value={incidentType}
              onChange={(e) => setIncidentType(e.target.value as ClinicCaseType)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:border-rose-500 focus:outline-none"
            >
              <option value="First Aid">First Aid (إسعاف أولي)</option>
              <option value="Emergency Drill">Emergency Drill (تمرين طوارئ)</option>
              <option value="Medical Check">Medical Check (فحص / متابعة)</option>
              <option value="Supply Stock">Supply Stock (مستلزمات العيادة)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">الموقع / القسم *</label>
            <input
              type="text"
              required
              value={locationZone}
              onChange={(e) => setLocationZone(e.target.value)}
              placeholder="مثال: العيادة الرئيسية / نقطة التجمع"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-rose-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">حالة المتابعة</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ClinicStatus)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:border-rose-500 focus:outline-none"
            >
              <option value="Resolved">Resolved (تم التعامل)</option>
              <option value="Follow-up">Follow-up (قيد المتابعة)</option>
              <option value="Escalated">Escalated (تحويل / تصعيد)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">ملخص الحالة أو الإجراء *</label>
            <input
              type="text"
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="وصف مختصر للحالة أو الفحص أو تمرين الإخلاء"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-rose-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">الإسعاف أو التجهيز المقدم</label>
            <input
              type="text"
              value={firstAidGiven}
              onChange={(e) => setFirstAidGiven(e.target.value)}
              placeholder="مثال: تعقيم وضماد / فحص حقيبة الطوارئ"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-rose-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 transition shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'جاري التسجيل...' : 'تسجيل بلاغ عيادة / طوارئ'}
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
            placeholder="بحث في سجلات العيادة (الرمز، الموقع، الملخص)..."
            className="w-full rounded-xl border border-slate-300 pr-10 pl-3.5 py-2 text-sm focus:border-rose-500 focus:outline-none"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'ALL' | ClinicCaseType)}
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:border-rose-500 focus:outline-none"
        >
          <option value="ALL">فلترة حسب النوع: كل الأنواع</option>
          <option value="First Aid">First Aid (إسعاف أولي)</option>
          <option value="Emergency Drill">Emergency Drill (تمرين طوارئ)</option>
          <option value="Medical Check">Medical Check (فحص / متابعة)</option>
          <option value="Supply Stock">Supply Stock (مستلزمات العيادة)</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ClinicStatus)}
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:border-rose-500 focus:outline-none"
        >
          <option value="ALL">فلترة حسب الحالة: كل الحالات</option>
          <option value="Resolved">Resolved (تم التعامل)</option>
          <option value="Follow-up">Follow-up (قيد المتابعة)</option>
          <option value="Escalated">Escalated (تحويل / تصعيد)</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-right">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
            <tr>
              <th className="py-3.5 px-4 whitespace-nowrap">الرمز</th>
              <th className="py-3.5 px-4 whitespace-nowrap">التاريخ</th>
              <th className="py-3.5 px-4 whitespace-nowrap">النوع</th>
              <th className="py-3.5 px-4 whitespace-nowrap">الموقع</th>
              <th className="py-3.5 px-4">الملخص</th>
              <th className="py-3.5 px-4">الإجراء المقدم</th>
              <th className="py-3.5 px-4 whitespace-nowrap">الحالة</th>
              <th className="py-3.5 px-4 whitespace-nowrap">إجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-500">
                  لا توجد سجلات مطابقة في العيادة والطوارئ.
                </td>
              </tr>
            ) : (
              filteredLogs.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                    {item.caseCode}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">{item.createdAt}</td>
                  <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">{item.incidentType}</td>
                  <td className="py-3 px-4 whitespace-nowrap">{item.locationZone}</td>
                  <td className="py-3 px-4">{item.summary}</td>
                  <td className="py-3 px-4 text-slate-600">{item.firstAidGiven || '-'}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <select
                      value={item.status}
                      onChange={(e) => onUpdateStatus(item.id, e.target.value as ClinicStatus)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${STATUS_BADGES[item.status]}`}
                    >
                      <option value="Resolved">Resolved</option>
                      <option value="Follow-up">Follow-up</option>
                      <option value="Escalated">Escalated</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onDeleteLog(item.id)}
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
