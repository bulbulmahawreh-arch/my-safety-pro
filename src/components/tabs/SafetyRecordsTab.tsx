'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { fetchOrgUnits, type OrgUnitRecord } from '../../lib/safetySync';
import {
  hasClosureProof,
  type SafetySeverity,
  type SafetyStatus,
} from '../../services/safetyStorageService';
import { QuickChips } from '../QuickChips';

export interface SafetyRecordItem {
  id?: string;
  reference_code?: string;
  referenceCode?: string;
  zone_name?: string;
  zoneName?: string;
  hazard_title?: string;
  hazardTitle?: string;
  severity?: SafetySeverity | string;
  status?: SafetyStatus | string;
  corrective_action?: string;
  correctiveAction?: string;
  workspace_id?: string | null;
  workspaceId?: string | null;
  sector?: string;
  site_name?: string;
  record_type?: string;
  risk_score?: number | null;
  due_date?: string | null;
  assigned_to?: string | null;
  closed_at?: string | null;
  attachments?: Array<{ name?: string; url: string; type?: string }>;
  metadata?: {
    closure_note?: string | null;
    likelihood?: number;
    impact?: number;
    [key: string]: unknown;
  };
  created_at?: string;
  createdAt?: string;
}

export interface SafetyRecordsTabProps {
  records?: SafetyRecordItem[] | null;
  workspaceId?: string | null;
  onAddRecord?: (record: SafetyRecordItem) => Promise<void> | void;
  onSaveRecord?: (record: SafetyRecordItem) => Promise<void> | void;
  onRefresh?: () => Promise<void> | void;
  isLoading?: boolean;
}

const SECTOR_OPTIONS = [
  { value: 'universal', ar: 'شامل', en: 'Universal' },
  { value: 'warehouses', ar: 'المستودعات', en: 'Warehouses' },
  { value: 'manufacturing', ar: 'التصنيع', en: 'Manufacturing' },
  { value: 'logistics', ar: 'اللوجستيات', en: 'Logistics' },
  { value: 'fire_energy', ar: 'الإطفاء والطاقة', en: 'Fire & Energy' },
  { value: 'clinic', ar: 'العيادة الطبية', en: 'Clinic' },
  { value: 'office', ar: 'مكتبي', en: 'Office' },
  { value: 'construction', ar: 'إنشائي', en: 'Construction' },
  { value: 'healthcare', ar: 'صحي', en: 'Healthcare' },
];

const SITE_OPTIONS = [
  'القسطل',
  'مستودعات الأعلاف',
  'العقبة',
  'المنطقة الحرة بالزرقاء',
];

function getRefCode(r: SafetyRecordItem): string {
  return String(r.reference_code ?? r.referenceCode ?? '').trim();
}
function getZoneName(r: SafetyRecordItem): string {
  return String(r.zone_name ?? r.zoneName ?? '').trim();
}
function getHazardTitle(r: SafetyRecordItem): string {
  return String(r.hazard_title ?? r.hazardTitle ?? '').trim();
}
function getCorrectiveAction(r: SafetyRecordItem): string {
  return String(r.corrective_action ?? r.correctiveAction ?? '').trim();
}
function getCreatedAt(r: SafetyRecordItem): string {
  return String(r.created_at ?? r.createdAt ?? '');
}
function getSector(r: SafetyRecordItem): string {
  return String(r.sector ?? 'universal').trim() || 'universal';
}
function getSiteName(r: SafetyRecordItem): string {
  return String(r.site_name ?? 'القسطل').trim() || 'القسطل';
}

function formatSector(sector: string, isAr: boolean): string {
  const found = SECTOR_OPTIONS.find((s) => s.value === sector);
  if (!found) return sector;
  return isAr ? found.ar : found.en;
}

function formatSeverity(value: string | undefined, isAr: boolean): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '-';
  if (!isAr) return raw;
  const key = raw.toLowerCase();
  if (key === 'low' || raw === 'منخفض') return 'منخفض';
  if (key === 'medium' || raw === 'متوسط') return 'متوسط';
  if (key === 'high' || raw === 'عالي') return 'عالي';
  if (key === 'critical' || raw === 'حرج') return 'حرج';
  return raw;
}

function formatStatus(value: string | undefined, isAr: boolean): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '-';
  if (!isAr) return raw;
  const key = raw.toLowerCase();
  if (key === 'open' || raw === 'مفتوح') return 'مفتوح';
  if (key === 'in_progress' || key === 'in progress' || raw === 'قيد المعالجة') {
    return 'قيد المعالجة';
  }
  if (key === 'closed' || raw === 'مغلق') return 'مغلق';
  return raw;
}

function formatZone(value: string | undefined, isAr: boolean): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '-';
  if (isAr && raw.toLowerCase() === 'general') return 'عام';
  return raw;
}

function isClosedValue(val: string): boolean {
  return val === 'Closed' || val === 'مغلق';
}

const SEVERITY_TO_CHIP: Record<string, string> = {
  Low: 'منخفض',
  Medium: 'متوسط',
  High: 'عالي',
  Critical: 'عالي',
};

const CHIP_TO_SEVERITY: Record<string, SafetySeverity> = {
  منخفض: 'Low',
  متوسط: 'Medium',
  عالي: 'High',
};

const STATUS_TO_CHIP: Record<string, string> = {
  Open: 'مفتوح',
  'In Progress': 'قيد المعالجة',
  Closed: 'مغلق',
};

const CHIP_TO_STATUS: Record<string, SafetyStatus> = {
  مفتوح: 'Open',
  'قيد المعالجة': 'In Progress',
  مغلق: 'Closed',
};

const fieldClass =
  'w-full rounded-xl border border-slate-200/90 bg-[#f4fdff] px-3.5 py-2.5 text-[16px] text-cyan-950 placeholder:text-slate-700/70 focus:border-cyan-600 focus:bg-white focus:outline-none';

export function SafetyRecordsTab({
  records,
  workspaceId = null,
  onAddRecord,
  onSaveRecord,
  onRefresh,
  isLoading = false,
}: SafetyRecordsTabProps) {
  const { locale } = useLanguage();
  const isAr = locale !== 'en';
  const safeRecords = useMemo<SafetyRecordItem[]>(
    () => (Array.isArray(records) ? records.filter(Boolean) : []),
    [records]
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [sectorFilter, setSectorFilter] = useState<string>('ALL');
  const [siteFilter, setSiteFilter] = useState<string>('ALL');

  const [referenceCode, setReferenceCode] = useState('');
  const [zoneName, setZoneName] = useState('');
  const [hazardTitle, setHazardTitle] = useState('');
  const [sector, setSector] = useState<string>('warehouses');
  const [siteName, setSiteName] = useState<string>('القسطل');
  const [recordType, setRecordType] = useState<string>('hazard');
  const [dueDate, setDueDate] = useState<string>('');
  const [assignedTo, setAssignedTo] = useState<string>('');
  const [likelihood, setLikelihood] = useState<number>(3);
  const [impact, setImpact] = useState<number>(3);
  const [severity, setSeverity] = useState<SafetySeverity>('Medium');
  const [status, setStatus] = useState<SafetyStatus>('Open');
  const [correctiveAction, setCorrectiveAction] = useState('');
  const [closureNoteDraft, setClosureNoteDraft] = useState('');

  const [pendingCloseRecord, setPendingCloseRecord] = useState<{
    record: SafetyRecordItem;
    nextStatus: string;
  } | null>(null);
  const [modalClosureNote, setModalClosureNote] = useState('');
  const [modalAttachmentUrl, setModalAttachmentUrl] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [, setOrgUnits] = useState<OrgUnitRecord[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('safety_org_units_cache_v1') || '[]');
    } catch {
      return [];
    }
  });
  const [selectedUnitId] = useState<string>('');

  useEffect(() => {
    fetchOrgUnits()
      .then((units) => {
        setOrgUnits(units);
        try {
          localStorage.setItem('safety_org_units_cache_v1', JSON.stringify(units));
        } catch {}
      })
      .catch(() => {});
  }, []);

  const stats = useMemo(() => {
    const total = safeRecords.length;
    const open = safeRecords.filter((r) => r.status === 'Open' || r.status === 'مفتوح').length;
    const inProgress = safeRecords.filter(
      (r) => r.status === 'In Progress' || r.status === 'قيد المعالجة'
    ).length;
    const closed = safeRecords.filter((r) => isClosedValue(String(r.status ?? ''))).length;
    return { total, open, inProgress, closed };
  }, [safeRecords]);

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return safeRecords.filter((r) => {
      const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
      const matchesSeverity = severityFilter === 'ALL' || r.severity === severityFilter;
      const matchesSector = sectorFilter === 'ALL' || getSector(r) === sectorFilter;
      const matchesSite = siteFilter === 'ALL' || getSiteName(r) === siteFilter;
      if (!matchesStatus || !matchesSeverity || !matchesSector || !matchesSite) return false;
      if (!q) return true;
      const haystack = [
        getRefCode(r),
        getZoneName(r),
        formatZone(getZoneName(r), true),
        getHazardTitle(r),
        getCorrectiveAction(r),
        getSector(r),
        getSiteName(r),
        String(r.assigned_to ?? ''),
        String(r.status ?? ''),
        formatStatus(String(r.status ?? ''), true),
        String(r.severity ?? ''),
        formatSeverity(String(r.severity ?? ''), true),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [safeRecords, searchTerm, statusFilter, severityFilter, sectorFilter, siteFilter]);

  function dispatchStatusChange(
    recId: string,
    nextStatus: string,
    proof?: { closureNote?: string; attachments?: Array<{ url: string; type?: string }> }
  ) {
    if (!recId || typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('safety-record-status-change', {
        detail: {
          id: recId,
          status: nextStatus,
          ...(proof ? { closureProof: proof } : {}),
        },
      })
    );
  }

  function handleStatusSelectChange(record: SafetyRecordItem, nextStatus: string) {
    const recId = String(record.id ?? '');
    if (!recId) return;
    if (isClosedValue(nextStatus)) {
      const existingProof = hasClosureProof({
        attachments: record.attachments,
        metadata: record.metadata,
      });
      if (!existingProof) {
        setModalClosureNote(String(record.metadata?.closure_note ?? ''));
        setModalAttachmentUrl(String(record.attachments?.[0]?.url ?? ''));
        setModalError(null);
        setPendingCloseRecord({ record, nextStatus });
        return;
      }
    }
    dispatchStatusChange(recId, nextStatus);
  }

  function handleConfirmClosureModal(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingCloseRecord) return;
    const attachments = modalAttachmentUrl.trim()
      ? [{ url: modalAttachmentUrl.trim(), type: 'evidence' }]
      : [];
    const valid = hasClosureProof({
      attachments,
      closureNote: modalClosureNote,
    });
    if (!valid) {
      setModalError(
        isAr
          ? 'يلزم إدخال ملاحظة إغلاق أو رابط مرفق إثبات قبل إغلاق السجل.'
          : 'A closure note or evidence attachment URL is required to close this record.'
      );
      return;
    }
    const recId = String(pendingCloseRecord.record.id ?? '');
    dispatchStatusChange(recId, pendingCloseRecord.nextStatus, {
      closureNote: modalClosureNote.trim(),
      attachments,
    });
    setPendingCloseRecord(null);
    setModalClosureNote('');
    setModalAttachmentUrl('');
    setModalError(null);
  }

  function dispatchDelete(recId: string) {
    if (!recId || typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('safety-record-delete', {
        detail: { id: recId },
      })
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const cleanHazard = hazardTitle.trim();
    if (!cleanHazard) {
      setFeedback({ type: 'error', text: isAr ? 'يرجى إدخال عنوان المخاطرة.' : 'Hazard title is required.' });
      return;
    }

    const attachments =
      isClosedValue(status) && closureNoteDraft.trim().length === 0
        ? []
        : [];
    if (isClosedValue(status) && !hasClosureProof({ attachments, closureNote: closureNoteDraft })) {
      setFeedback({
        type: 'error',
        text: isAr
          ? 'يلزم إدخال ملاحظة إغلاق عند حفظ السجل بحالة مغلق.'
          : 'Closure note is required when saving a Closed record.',
      });
      return;
    }

    const riskScore = Math.min(25, Math.max(1, likelihood * impact));

    const payload: SafetyRecordItem = {
      reference_code: referenceCode.trim() || `SR-${Date.now()}`,
      zone_name: zoneName.trim() || 'General',
      hazard_title: cleanHazard,
      ...(selectedUnitId ? { unit_id: selectedUnitId } : {}),
      severity,
      status,
      corrective_action: correctiveAction.trim(),
      workspace_id: workspaceId ?? null,
      sector,
      site_name: siteName,
      record_type: recordType,
      risk_score: riskScore,
      due_date: dueDate || null,
      assigned_to: assignedTo.trim() || null,
      attachments,
      metadata: {
        likelihood,
        impact,
        ...(closureNoteDraft.trim() ? { closure_note: closureNoteDraft.trim() } : {}),
      },
    };

    const submitHandler = onAddRecord ?? onSaveRecord;
    if (!submitHandler) {
      setFeedback({ type: 'error', text: isAr ? 'تعذر حفظ السجل.' : 'Save handler is missing.' });
      return;
    }

    try {
      setSubmitting(true);
      await submitHandler(payload);
      setReferenceCode('');
      setZoneName('');
      setHazardTitle('');
      setSeverity('Medium');
      setStatus('Open');
      setCorrectiveAction('');
      setClosureNoteDraft('');
      setDueDate('');
      setAssignedTo('');
      setLikelihood(3);
      setImpact(3);
      setFeedback({ type: 'success', text: isAr ? 'تم حفظ السجل بنجاح.' : 'Saved successfully.' });
      if (onRefresh) await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : isAr ? 'تعذر حفظ السجل.' : 'Failed to save record.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="msp-page-shell records-shell space-y-4 pb-20 text-cyan-950" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="kpi-grid records-kpi-grid grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 kpi-card px-3 py-2">
          <div className="text-[16px] font-medium text-slate-700">{isAr ? 'إجمالي السجلات' : 'Total Records'}</div>
          <div className="mt-1 text-2xl font-bold text-cyan-950">{stats.total}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 kpi-card px-3 py-2">
          <div className="text-[16px] font-medium text-slate-700">{isAr ? 'مفتوح' : 'Open'}</div>
          <div className="mt-1 text-2xl font-bold text-amber-900">{stats.open}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 kpi-card px-3 py-2">
          <div className="text-[16px] font-medium text-slate-700">{isAr ? 'قيد المعالجة' : 'In Progress'}</div>
          <div className="mt-1 text-2xl font-bold text-teal-900">{stats.inProgress}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 kpi-card px-3 py-2">
          <div className="text-[16px] font-medium text-slate-700">{isAr ? 'مغلق' : 'Closed'}</div>
          <div className="mt-1 text-2xl font-bold text-emerald-900">{stats.closed}</div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-slate-200/90 bg-[#f4fdff] p-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-cyan-950">{isAr ? 'إضافة سجل سلامة جديد' : 'Add Safety Record'}</h3>
          {onRefresh && (
            <button
              type="button"
              onClick={() => void onRefresh()}
              disabled={isLoading || submitting}
              className="rounded-xl border border-cyan-300 bg-white px-4 py-2.5 text-[16px] font-semibold text-slate-800 hover:bg-cyan-100 disabled:opacity-50"
            >
              {isAr ? 'تحديث' : 'Refresh'}
            </button>
          )}
        </div>

        <QuickChips
          severity={SEVERITY_TO_CHIP[severity] ?? 'متوسط'}
          onChangeSeverity={(val) => setSeverity(CHIP_TO_SEVERITY[val] ?? 'Medium')}
          status={STATUS_TO_CHIP[status] ?? 'مفتوح'}
          onChangeStatus={(val) => setStatus(CHIP_TO_STATUS[val] ?? 'Open')}
        />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            id="record-reference"
            name="recordReference"
            aria-label="الرمز المرجعي"
            type="text"
            placeholder={isAr ? 'الرمز المرجعي (اختياري)' : 'Reference Code (optional)'}
            value={referenceCode}
            onChange={(e) => setReferenceCode(e.target.value)}
            className={fieldClass}
          />
          <input
            id="record-zone"
            name="recordZone"
            aria-label="المنطقة أو القسم"
            type="text"
            placeholder={isAr ? 'المنطقة / القسم' : 'Zone / Department'}
            value={zoneName}
            onChange={(e) => setZoneName(e.target.value)}
            className={fieldClass}
          />
          <input
            id="record-hazard-title"
            name="recordHazardTitle"
            aria-label="عنوان المخاطرة"
            type="text"
            placeholder={isAr ? 'عنوان المخاطرة *' : 'Hazard Title *'}
            value={hazardTitle}
            onChange={(e) => setHazardTitle(e.target.value)}
            className={fieldClass}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <select
            id="record-sector"
            name="recordSector"
            aria-label="القطاع"
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className={fieldClass}
          >
            {SECTOR_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {isAr ? opt.ar : opt.en}
              </option>
            ))}
          </select>

          <select
            id="record-site"
            name="recordSite"
            aria-label="الموقع"
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            className={fieldClass}
          >
            {SITE_OPTIONS.map((site) => (
              <option key={site} value={site}>
                {site}
              </option>
            ))}
          </select>

          <select
            id="record-type"
            name="recordType"
            aria-label="نوع السجل"
            value={recordType}
            onChange={(e) => setRecordType(e.target.value)}
            className={fieldClass}
          >
            <option value="hazard">{isAr ? 'مخاطرة' : 'Hazard'}</option>
            <option value="incident">{isAr ? 'حادث' : 'Incident'}</option>
            <option value="near_miss">{isAr ? 'حادث وشيك' : 'Near Miss'}</option>
            <option value="inspection">{isAr ? 'تفتيش' : 'Inspection'}</option>
            <option value="ptw">{isAr ? 'تصريح عمل' : 'PTW'}</option>
            <option value="environmental">{isAr ? 'بيئي' : 'Environmental'}</option>
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <select
            id="record-severity"
            name="recordSeverity"
            aria-label="درجة الخطورة"
            value={severity}
            onChange={(e) => setSeverity(e.target.value as SafetySeverity)}
            className={fieldClass}
          >
            <option value="Low">{isAr ? 'منخفض' : 'Low'}</option>
            <option value="Medium">{isAr ? 'متوسط' : 'Medium'}</option>
            <option value="High">{isAr ? 'عالي' : 'High'}</option>
            <option value="Critical">{isAr ? 'حرج' : 'Critical'}</option>
          </select>

          <select
            id="record-status"
            name="recordStatus"
            aria-label="حالة السجل"
            value={status}
            onChange={(e) => setStatus(e.target.value as SafetyStatus)}
            className={fieldClass}
          >
            <option value="Open">{isAr ? 'مفتوح' : 'Open'}</option>
            <option value="In Progress">{isAr ? 'قيد المعالجة' : 'In Progress'}</option>
            <option value="Closed">{isAr ? 'مغلق' : 'Closed'}</option>
          </select>

          <input
            id="record-due-date"
            name="recordDueDate"
            aria-label="ت ا ر ي خ   ا ل ا س ت ح ق ا ق"
            type="date" dir="ltr"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className={fieldClass}
          />

          <input
            id="record-assigned-to"
            name="recordAssignedTo"
            aria-label="المسؤول عن التنفيذ"
            type="text"
            placeholder={isAr ? 'المسؤول عن التنفيذ' : 'Assigned To'}
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            className={fieldClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            id="record-corrective-action"
            name="recordCorrectiveAction"
            aria-label="الإجراء التصحيحي"
            type="text"
            placeholder={isAr ? 'الإجراء التصحيحي' : 'Corrective Action'}
            value={correctiveAction}
            onChange={(e) => setCorrectiveAction(e.target.value)}
            className={fieldClass}
          />
          <div className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[15px]">
            <span className="font-semibold text-slate-800">
              {isAr ? 'درجة الخطورة:' : 'Risk:'} {likelihood * impact}/25
            </span>
            <input
              type="number"
              min={1}
              max={5}
              value={likelihood}
              onChange={(e) => setLikelihood(Number(e.target.value) || 3)}
              aria-label="الاحتمالية"
              className="w-16 rounded border border-slate-200/90 px-2 py-1 text-center"
            />
            <span>×</span>
            <input
              type="number"
              min={1}
              max={5}
              value={impact}
              onChange={(e) => setImpact(Number(e.target.value) || 3)}
              aria-label="الأثر"
              className="w-16 rounded border border-slate-200/90 px-2 py-1 text-center"
            />
          </div>
          {isClosedValue(status) && (
            <input
              id="record-closure-note"
              name="recordClosureNote"
              aria-label="ملاحظة إثبات الإغلاق"
              type="text"
              placeholder={isAr ? 'ملاحظة إثبات الإغلاق (مطلوبة) *' : 'Closure note (required) *'}
              value={closureNoteDraft}
              onChange={(e) => setClosureNoteDraft(e.target.value)}
              className={fieldClass}
            />
          )}
        </div>

        {feedback && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-[16px] font-medium ${
              feedback.type === 'success'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-rose-300 bg-rose-50 text-rose-900'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="min-h-[44px] w-full rounded-xl bg-slate-800 px-5 py-2.5 text-[16px] font-semibold text-white transition hover:bg-slate-900 disabled:opacity-50 md:w-auto"
        >
          {submitting ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ السجل' : 'Save Record'}
        </button>
      </form>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <input
          id="records-search"
          name="recordsSearch"
          aria-label="بحث في سجلات السلامة"
          type="text"
          placeholder={isAr ? 'بحث بالرمز أو المنطقة أو المخاطرة...' : 'Search by code, zone, or hazard...'}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className={`min-w-0 flex-1 sm:min-w-[200px] ${fieldClass}`}
        />
        <select
          id="records-sector-filter"
          name="recordsSectorFilter"
          aria-label="تصفية حسب القطاع"
          value={sectorFilter}
          onChange={(e) => setSectorFilter(e.target.value)}
          className={`sm:w-auto ${fieldClass}`}
        >
          <option value="ALL">{isAr ? 'كل القطاعات' : 'All Sectors'}</option>
          {SECTOR_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {isAr ? opt.ar : opt.en}
            </option>
          ))}
        </select>
        <select
          id="records-site-filter"
          name="recordsSiteFilter"
          aria-label="تصفية حسب الموقع"
          value={siteFilter}
          onChange={(e) => setSiteFilter(e.target.value)}
          className={`sm:w-auto ${fieldClass}`}
        >
          <option value="ALL">{isAr ? 'كل المواقع' : 'All Sites'}</option>
          {SITE_OPTIONS.map((site) => (
            <option key={site} value={site}>
              {site}
            </option>
          ))}
        </select>
        <select
          id="records-status-filter"
          name="recordsStatusFilter"
          aria-label="تصفية حسب الحالة"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={`sm:w-auto ${fieldClass}`}
        >
          <option value="ALL">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
          <option value="Open">{isAr ? 'مفتوح' : 'Open'}</option>
          <option value="In Progress">{isAr ? 'قيد المعالجة' : 'In Progress'}</option>
          <option value="Closed">{isAr ? 'مغلق' : 'Closed'}</option>
        </select>
        <select
          id="records-severity-filter"
          name="recordsSeverityFilter"
          aria-label="تصفية حسب درجة الخطورة"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className={`sm:w-auto ${fieldClass}`}
        >
          <option value="ALL">{isAr ? 'كل الدرجات' : 'All Severities'}</option>
          <option value="Low">{isAr ? 'منخفض' : 'Low'}</option>
          <option value="Medium">{isAr ? 'متوسط' : 'Medium'}</option>
          <option value="High">{isAr ? 'عالي' : 'High'}</option>
          <option value="Critical">{isAr ? 'حرج' : 'Critical'}</option>
        </select>
      </div>

      {/* بطاقات عرض للموبايل */}
      <div className="space-y-5 md:hidden">
        {isLoading ? (
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 text-center text-[16px] text-slate-700">
            {isAr ? 'جاري تحميل السجلات...' : 'Loading records...'}
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 text-center text-[16px] text-slate-700">
            {isAr ? 'لا توجد سجلات مطابقة.' : 'No matching records.'}
          </div>
        ) : (
          filteredRecords.map((record, idx) => {
            const recId = String(record.id ?? '');
            const currentStatus = String(record.status ?? 'Open');
            const dateStr = getCreatedAt(record)
              ? new Date(getCreatedAt(record)).toLocaleDateString(isAr ? 'ar-JO' : 'en-US')
              : '-';

            return (
              <div
                key={record.id ?? `${getRefCode(record)}-${idx}`}
                className="space-y-2.5 rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[16px] text-slate-700">{getRefCode(record) || '-'}</div>
                    <div className="break-words text-[16px] font-bold text-cyan-950">
                      {getHazardTitle(record) || '-'}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-cyan-50 px-2 py-1 text-[16px] font-semibold text-slate-800">
                    {formatSeverity(String(record.severity ?? ''), isAr)}
                    {record.risk_score ? ` (${record.risk_score})` : ''}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[15px] text-slate-700">
                  <div>
                    <span className="font-semibold">{isAr ? 'القطاع: ' : 'Sector: '}</span>
                    {formatSector(getSector(record), isAr)}
                  </div>
                  <div>
                    <span className="font-semibold">{isAr ? 'الموقع: ' : 'Site: '}</span>
                    {getSiteName(record)}
                  </div>
                  <div>
                    <span className="font-semibold">{isAr ? 'المنطقة: ' : 'Zone: '}</span>
                    {formatZone(getZoneName(record), isAr)}
                  </div>
                  <div>
                    <span className="font-semibold">{isAr ? 'التاريخ: ' : 'Date: '}</span>
                    {dateStr}
                  </div>
                </div>

                {record.due_date && (
                  <div className="text-[14px] text-slate-700">
                    {isAr ? 'الاستحقاق: ' : 'Due: '}
                    {record.due_date}
                  </div>
                )}

                {getCorrectiveAction(record) && (
                  <div className="break-words rounded-lg bg-[#f4fdff] px-3 py-2 text-[16px] text-slate-800">
                    <span className="font-semibold">{isAr ? 'الإجراء التصحيحي: ' : 'Corrective Action: '}</span>
                    {getCorrectiveAction(record)}
                  </div>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <select
                    id={`record-card-status-${record.id ?? idx}`}
                    name={`recordCardStatus_${record.id ?? idx}`}
                    aria-label="تغيير حالة السجل"
                    value={currentStatus}
                    onChange={(e) => handleStatusSelectChange(record, e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-[#6ba8c2] bg-[#f4fafd] px-2.5 py-1.5 text-[16px] text-[#0b2e3d]"
                  >
                    <option value="Open">{isAr ? 'مفتوح' : 'Open'}</option>
                    <option value="In Progress">{isAr ? 'قيد المعالجة' : 'In Progress'}</option>
                    <option value="Closed">{isAr ? 'مغلق' : 'Closed'}</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => dispatchDelete(recId)}
                    className="shrink-0 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-[16px] font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    {isAr ? 'حذف' : 'Delete'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* جدول لسطح المكتب */}
      <div className="no-scrollbar hidden overflow-x-auto rounded-xl border border-slate-200/90 bg-white md:block">
        <table className="w-full min-w-[920px] text-start text-[16px] text-cyan-950">
          <thead className="border-b border-slate-200/90 bg-slate-100 text-slate-800">
            <tr>
              <th className="p-3.5 font-semibold">{isAr ? 'الرمز' : 'Code'}</th>
              <th className="p-3.5 font-semibold">{isAr ? 'القطاع / الموقع' : 'Sector / Site'}</th>
              <th className="p-3.5 font-semibold">{isAr ? 'المنطقة' : 'Zone'}</th>
              <th className="p-3.5 font-semibold">{isAr ? 'المخاطرة' : 'Hazard'}</th>
              <th className="p-3.5 font-semibold">{isAr ? 'الخطورة' : 'Severity'}</th>
              <th className="p-3.5 font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
              <th className="p-3.5 font-semibold">{isAr ? 'الاستحقاق' : 'Due'}</th>
              <th data-col="actions" className="px-3 py-2.5 text-right font-semibold">
                {isAr ? 'إجراءات' : 'Actions'}
              </th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={8} className="p-5 text-center text-slate-700">
                  {isAr ? 'جاري تحميل السجلات...' : 'Loading records...'}
                </td>
              </tr>
            ) : filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-5 text-center text-slate-700">
                  {isAr ? 'لا توجد سجلات مطابقة.' : 'No matching records.'}
                </td>
              </tr>
            ) : (
              filteredRecords.map((record, idx) => {
                const recId = String(record.id ?? '');
                return (
                  <tr
                    key={record.id ?? `${getRefCode(record)}-${idx}`}
                    className="border-b border-slate-200/80 hover:bg-slate-50"
                  >
                    <td className="p-3.5 font-mono text-slate-800">{getRefCode(record) || '-'}</td>
                    <td className="p-3.5">
                      <div className="font-semibold text-cyan-950">{getSiteName(record)}</div>
                      <div className="text-sm text-slate-700">{formatSector(getSector(record), isAr)}</div>
                    </td>
                    <td className="p-3.5">{formatZone(getZoneName(record), isAr)}</td>
                    <td className="p-3.5">
                      <div className="font-semibold text-cyan-950">{getHazardTitle(record) || '-'}</div>
                      {getCorrectiveAction(record) && (
                        <div className="text-sm text-slate-700">{getCorrectiveAction(record)}</div>
                      )}
                    </td>
                    <td className="p-3.5">
                      {formatSeverity(String(record.severity ?? ''), isAr)}
                      {record.risk_score ? ` (${record.risk_score})` : ''}
                    </td>
                    <td className="p-3.5">
                      <div>{formatStatus(String(record.status ?? ''), isAr)}</div>
                      {record.closed_at && (
                        <div className="text-sm text-emerald-700">
                          {new Date(record.closed_at).toLocaleDateString(isAr ? 'ar-JO' : 'en-US')}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 text-slate-700">
                      {record.due_date ||
                        (getCreatedAt(record)
                          ? new Date(getCreatedAt(record)).toLocaleDateString(isAr ? 'ar-JO' : 'en-US')
                          : '-')}
                    </td>
                    <td data-cell="actions" className="whitespace-nowrap px-3 py-2.5">
                      <div className="flex items-center gap-3">
                        <select
                          id={`record-row-status-${record.id ?? idx}`}
                          name={`recordRowStatus_${record.id ?? idx}`}
                          aria-label="تغيير حالة السجل"
                          value={String(record.status ?? 'Open')}
                          onChange={(e) => handleStatusSelectChange(record, e.target.value)}
                          className="rounded-lg border border-[#6ba8c2] bg-[#f4fafd] px-2 py-1 text-[16px] text-[#0b2e3d]"
                        >
                          <option value="Open">{isAr ? 'مفتوح' : 'Open'}</option>
                          <option value="In Progress">{isAr ? 'قيد المعالجة' : 'In Progress'}</option>
                          <option value="Closed">{isAr ? 'مغلق' : 'Closed'}</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => dispatchDelete(recId)}
                          className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-[16px] font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          {isAr ? 'حذف' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* نافذة إثبات الإغلاق */}
      {pendingCloseRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleConfirmClosureModal}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xl"
          >
            <h4 className="text-lg font-bold text-cyan-950">
              {isAr ? 'إثبات إغلاق السجل' : 'Closure Proof Required'}
            </h4>
            <p className="text-sm text-slate-700">
              {isAr
                ? 'أدخل ملاحظة إغلاق أو رابط صورة/مرفق إثبات قبل اعتماد إغلاق السجل.'
                : 'Enter a closure note or evidence URL before closing this record.'}
            </p>
            <textarea
              value={modalClosureNote}
              onChange={(e) => setModalClosureNote(e.target.value)}
              rows={3}
              placeholder={isAr ? 'ملاحظة الإغلاق / الإجراء المنفذ...' : 'Closure note...'}
              className={fieldClass}
            />
            <input
              type="url"
              value={modalAttachmentUrl}
              onChange={(e) => setModalAttachmentUrl(e.target.value)}
              placeholder={isAr ? 'رابط مرفق الإثبات (اختياري)' : 'Evidence URL (optional)'}
              className={fieldClass}
            />
            {modalError && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800">
                {modalError}
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingCloseRecord(null);
                  setModalError(null);
                }}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                {isAr ? 'تأكيد الإغلاق' : 'Confirm Close'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default SafetyRecordsTab;
