'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, HeartPulse, Cloud, HardDrive, Sparkles } from 'lucide-react';
import { SafetyRecord, ClinicEmergencyEntry, PiSessionInfo } from '../types/safety';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  loadSafetyRecords,
  addSafetyRecord,
  updateSafetyStatus,
  deleteSafetyRecord,
  loadClinicLogs,
  addClinicLog,
  updateClinicStatus,
  deleteClinicLog,
} from '../services/safetyStorageService';
import SafetyRecordsTab from '../components/tabs/SafetyRecordsTab';
import ClinicEmergencyTab from '../components/tabs/ClinicEmergencyTab';

type ActiveTab = 'safety' | 'clinic';

interface PiAuthResult {
  user?: {
    username?: string;
    uid?: string;
  };
}

interface PiSdk {
  authenticate: (
    scopes: string[],
    onIncompletePaymentFound: (payment: unknown) => void
  ) => Promise<PiAuthResult>;
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('safety');
  const [safetyRecords, setSafetyRecords] = useState<SafetyRecord[]>([]);
  const [clinicLogs, setClinicLogs] = useState<ClinicEmergencyEntry[]>([]);
  const [dataSource, setDataSource] = useState<'supabase' | 'local'>('local');
  const [piSession, setPiSession] = useState<PiSessionInfo>({ connected: false });
  const [statusBanner, setStatusBanner] = useState<string>('');

  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    let isActive = true;

    async function init() {
      try {
        const [safetyRes, clinicRes] = await Promise.all([
          loadSafetyRecords(),
          loadClinicLogs(),
        ]);

        if (!isActive) return;

        setSafetyRecords(safetyRes.records);
        setClinicLogs(clinicRes.logs);

        const hasSupabaseSource =
          supabaseReady &&
          (safetyRes.source === 'supabase' || clinicRes.source === 'supabase');
        setDataSource(hasSupabaseSource ? 'supabase' : 'local');
      } catch {
        if (!isActive) return;
        setDataSource('local');
      }
    }

    void init();

    return () => {
      isActive = false;
    };
  }, [supabaseReady]);

  const handleConnectPi = async () => {
    if (typeof window === 'undefined') return;
    const pi = (window as unknown as { Pi?: PiSdk }).Pi;

    if (pi && typeof pi.authenticate === 'function') {
      try {
        const auth = await pi.authenticate(['username'], () => {});
        setPiSession({
          connected: true,
          username: auth.user?.username ?? 'PiMember',
          uid: auth.user?.uid,
        });
        setStatusBanner(`تم الربط مع Pi Network (${auth.user?.username ?? 'متصل'})`);
        return;
      } catch {
        setStatusBanner('تعذر إتمام مصادقة Pi Network، تم الإبقاء على الجلسة المحلية.');
        return;
      }
    }

    setPiSession({
      connected: true,
      username: 'Preview-User',
      uid: 'local-preview',
    });
    setStatusBanner('تم تفعيل جلسة المعاينة (Pi SDK غير متاح خارج متصفح Pi)');
  };

  const handleAddSafety = async (record: SafetyRecord) => {
    const result = await addSafetyRecord(record);
    setSafetyRecords(result.records);
    setStatusBanner(
      result.synced
        ? 'تم حفظ سجل السلامة ومزامنته مع Supabase بنجاح.'
        : 'تم حفظ سجل السلامة محلياً بنجاح.'
    );
  };

  const handleChangeSafetyStatus = async (id: string, status: SafetyRecord['status']) => {
    const result = await updateSafetyStatus(id, status);
    setSafetyRecords(result.records);
    setStatusBanner('تم تحديث حالة السجل.');
  };

  const handleDeleteSafety = async (id: string) => {
    const updated = await deleteSafetyRecord(id);
    setSafetyRecords(updated);
    setStatusBanner('تم حذف السجل المحدد.');
  };

  const handleAddClinic = async (entry: ClinicEmergencyEntry) => {
    const result = await addClinicLog(entry);
    setClinicLogs(result.logs);
    setStatusBanner(
      result.synced
        ? 'تم حفظ سجل العيادة والطوارئ ومزامنته مع Supabase بنجاح.'
        : 'تم حفظ سجل العيادة والطوارئ محلياً بنجاح.'
    );
  };

  const handleChangeClinicStatus = async (id: string, status: ClinicEmergencyEntry['status']) => {
    const result = await updateClinicStatus(id, status);
    setClinicLogs(result.logs);
    setStatusBanner('تم تحديث حالة بلاغ العيادة.');
  };

  const handleDeleteClinic = async (id: string) => {
    const updated = await deleteClinicLog(id);
    setClinicLogs(updated);
    setStatusBanner('تم حذف بلاغ العيادة المحدد.');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <header className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="p-3 rounded-xl bg-slate-900 text-white shrink-0">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">My Safety Pro</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              نظام شخصي متكامل لإدارة سجلات السلامة، تقييم المخاطر، العيادة والطوارئ، وتصدير التقارير (CSV / PDF)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
              supabaseReady
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            {supabaseReady ? <Cloud className="w-3.5 h-3.5" /> : <HardDrive className="w-3.5 h-3.5" />}
            {supabaseReady ? `Supabase (${dataSource})` : 'تخزين محلي'}
          </span>

          <button
            type="button"
            onClick={handleConnectPi}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {piSession.connected ? `Pi: ${piSession.username}` : 'ربط Pi Network'}
          </button>
        </div>
      </header>

      {statusBanner && (
        <div className="bg-sky-50 border border-sky-200 text-sky-900 px-4 py-3 rounded-xl text-sm flex items-center justify-between">
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner('')}
            className="text-xs font-semibold text-sky-700 hover:text-sky-950"
          >
            إغلاق
          </button>
        </div>
      )}

      <nav className="inline-flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
        <button
          type="button"
          onClick={() => setActiveTab('safety')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'safety'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          سجلات السلامة والمخاطر
          <span
            className={`px-2 py-0.5 rounded-full text-xs ${
              activeTab === 'safety' ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {safetyRecords.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('clinic')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'clinic'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <HeartPulse className="w-4 h-4" />
          العيادة والطوارئ
          <span
            className={`px-2 py-0.5 rounded-full text-xs ${
              activeTab === 'clinic' ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {clinicLogs.length}
          </span>
        </button>
      </nav>

      {activeTab === 'safety' ? (
        <SafetyRecordsTab
          records={safetyRecords}
          onAddRecord={handleAddSafety}
          onUpdateStatus={handleChangeSafetyStatus}
          onDeleteRecord={handleDeleteSafety}
          piUsername={piSession.username}
        />
      ) : (
        <ClinicEmergencyTab
          logs={clinicLogs}
          onAddLog={handleAddClinic}
          onUpdateStatus={handleChangeClinicStatus}
          onDeleteLog={handleDeleteClinic}
          piUsername={piSession.username}
        />
      )}
    </main>
  );
}
