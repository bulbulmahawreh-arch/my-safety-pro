'use client';

import { loadExtraTabState, saveExtraTabState } from '../services/extraTabsStorageService';
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SmartAssistantModal } from '../components/SmartAssistantModal';
import { SyncQueueBar } from '../components/SyncQueueBar';
import { loadLocalClinicLogs } from '../lib/clinicDemoAdapter';
import { OneHandSafetyBar } from "../components/OneHandSafetyBar";
import { SafetyAiChatDrawer } from '@/components/ui/SafetyAiChatDrawer';
import MobileOneHandedShell, {
  type MobileNavItem,
  type MobileQuickAction,
  type MobileTimelineItem,
} from '../components/mobile/MobileOneHandedShell';
import MobileNavMenu from '../components/MobileNavMenu';
import { ShieldAlert, Siren, BellRing, Flame, GraduationCap, BarChart3, FileCheck, Settings } from 'lucide-react';
import { logAudit } from '../lib/safetySync';

import React, { Component, type ErrorInfo, type ReactNode, useEffect, useMemo, useState, useCallback } from 'react';
import { exportRowsToCsv } from '../lib/csvExport';
import { attachAuditMetadata, type AuditEntry } from '../lib/recordGovernance';
import { KpiSummaryStrip, type KpiSummaryItem } from '../components/ui/KpiSummaryStrip';
import { ReportExportBar } from '../components/ui/ReportExportBar';
import { PrintReportHeader } from '../components/ui/PrintReportHeader';
import { PrintReportFooter } from '../components/ui/PrintReportFooter';
import { ClinicFefoTab } from '../components/tabs/ClinicFefoTab';
import { ExtraTabModal, type ExtraModalField } from '../components/tabs/ExtraTabModal';
import { EmergencyDrillsTab } from '../components/tabs/EmergencyDrillsTab';
import { FireSystemsTab } from '../components/tabs/FireSystemsTab';
import { FleetSafetyTab } from '../components/tabs/FleetSafetyTab';
import { InspectionsTab } from '../components/tabs/InspectionsTab';
import { PermitsPtwTab } from '../components/tabs/PermitsPtwTab';
import { PpeUniformsTab } from '../components/tabs/PpeUniformsTab';
import { TrainingsTab } from '../components/tabs/TrainingsTab';
import type {
  InspectionEntry,
  ClinicFefoItem,
  FirePanelEntry,
  FleetEntry,
  TrainingEntry,
} from '../components/tabs/extraTabsTypes';
import type {
  PermitToWorkEntry,
  PpeUniformEntry,
  EmergencyDrillEntry,
} from '../components/tabs/extraTabsPhaseTwoTypes';
import BrandLogo from '../components/BrandLogo';
import { useLanguage } from '../i18n/LanguageContext';
import { pickLocale } from '../i18n/tabsDictionary';
import SafetyRecordsTab from '../components/tabs/SafetyRecordsTab';
import ClinicEmergencyTab from '../components/tabs/ClinicEmergencyTab';
import EvacuationPlanTab from '../components/tabs/EvacuationPlanTab';
import PermitsEquipmentTab from '../components/tabs/PermitsEquipmentTab';
import TrainingAwarenessTab from '../components/tabs/TrainingAwarenessTab';
import RiskAnalysisTab from '../components/tabs/RiskAnalysisTab';
import SettingsZonesTab from '../components/tabs/SettingsZonesTab';
import ReadyFormsHubTab from '../components/tabs/ReadyFormsHubTab';
import { isSupabaseConfigured } from '../lib/supabase';
import { saveSafetyRecordLocally, loadLocalSafetyRecords } from '../lib/safetyDemoAdapter';
import {
  loadSafetyRecords,
  addSafetyRecord,
  updateSafetyStatus,
  deleteSafetyRecord,
  loadClinicLogs,
  addClinicLog,
  updateClinicStatus,
  deleteClinicLog,
  loadUserWorkspaces,
  type WorkspaceItem,
  loadDepartments,
  saveDepartments,
  loadZones,
  saveZones,
  loadVehicleInspections,
  saveVehicleInspections,
  loadWorkPermits,
  saveWorkPermits,
  loadFireAlarms,
  saveFireAlarms,
  loadTrainingSessions,
  saveTrainingSessions,
  loadRiskAssessments,
  saveRiskAssessments,
} from '../services/safetyStorageService';
import type {
  SafetyRecord,
  ClinicEmergencyEntry,
  MainMenuKey,
  DepartmentItem,
  ZoneItem,
  VehicleInspectionEntry,
  WorkPermitEntry,
  FireAlarmEntry,
  TrainingSessionEntry,
  RiskAssessmentEntry,
} from '../types/safety';
import { asArray, extractClinicLogs, extractSafetyRecords, normalizeWorkspaceSnapshotRows } from "@/core/workspaceNormalizers";

type ExtendedMenuKey = MainMenuKey | 'ready_forms';
type ActiveTabKey = ExtendedMenuKey | 'evacuation_plan' | 'inspections' | 'clinic_fefo' | 'fire_systems' | 'fleet_safety' | 'trainings' | 'permits_ptw' | 'ppe_uniforms' | 'emergency_drills';
type EquipmentQuickSection = 'vehicles' | 'permits' | 'alarms' | 'qr';

const ACTIVE_TAB_STORAGE_KEY = 'msp_active_tab';
const ALLOWED_TABS: ActiveTabKey[] = [
  'safety_risk',
  'clinic_emergency',
  'evacuation_plan',
  'permits_equipment',
  'training_awareness',
  'risk_analysis',
  'ready_forms',
  'settings_zones',

  'inspections',
  'clinic_fefo',
  'fire_systems',
  'fleet_safety',
  'trainings',
  'permits_ptw',
  'ppe_uniforms',
  'emergency_drills',
];

function formatTaskStatusAr(status: unknown): string {
  const raw = String(status ?? '').trim();
  if (!raw) return 'مفتوح';
  const key = raw.toLowerCase();
  if (key === 'open' || raw === 'مفتوح') return 'مفتوح';
  if (key === 'in_progress' || key === 'in progress' || raw === 'قيد المعالجة') return 'قيد المعالجة';
  if (key === 'closed' || raw === 'مغلق') return 'مغلق';
  if (key === 'active' || raw === 'نشط' || raw === 'قيد التنفيذ') return 'نشط';
  return raw;
}

function formatTaskZoneAr(zone: unknown): string {
  const raw = String(zone ?? '').trim();
  if (!raw) return 'عام';
  if (raw.toLowerCase() === 'general') return 'عام';
  return raw;
}

class TabErrorBoundary extends Component<
  { children: ReactNode; tabName: string },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode; tabName: string }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع أثناء تحميل التبويب.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`Tab error [${this.props.tabName}]:`, error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="space-y-2 rounded-xl border border-cyan-300 bg-cyan-50 p-5 text-cyan-950">
          <div className="font-bold">تعذر عرض التبويب: {this.props.tabName}</div>
          <p className="text-sm text-cyan-800">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="rounded-xl bg-cyan-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#075985]"
          >
            إعادة المحاولة
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function HomePage() {
  const [qrOpenNonce, setQrOpenNonce] = useState<number>(0);
  const { t, dir, locale, toggleLocale, dict } = useLanguage();
  const isAr = dir === 'rtl';

  const [activeTab, setActiveTab] = useState<ActiveTabKey>('safety_risk');
  const [inspections, setInspections] = useState<InspectionEntry[]>([]);
  const [trainingSessions, setTrainingSessions] = useState<TrainingSessionEntry[]>([]);
  const [extraTrainings, setExtraTrainings] = useState<TrainingEntry[]>(() => loadExtraTabState<TrainingEntry[]>('trainings', [], 'default'));
  const [clinicFefoItems] = useState<ClinicFefoItem[]>([]);
  const [firePanels, setFirePanels] = useState<FirePanelEntry[]>(() => loadExtraTabState<FirePanelEntry[]>('fire_systems', [], 'default'));
  const [fleetVehicles, setFleetVehicles] = useState<FleetEntry[]>(() => loadExtraTabState<FleetEntry[]>('fleet_safety', [], 'default'));
  const [permitsPtw, setPermitsPtw] = useState<PermitToWorkEntry[]>(() => loadExtraTabState<PermitToWorkEntry[]>('permits_ptw', [], 'default'));
  const [ppeUniforms, setPpeUniforms] = useState<PpeUniformEntry[]>(() => loadExtraTabState<PpeUniformEntry[]>('ppe_uniforms', [], 'default'));
  const [emergencyDrills, setEmergencyDrills] = useState<EmergencyDrillEntry[]>(() => loadExtraTabState<EmergencyDrillEntry[]>('emergency_drills', [], 'default'));

        const [extraSearchQuery, setExtraSearchQuery] = useState('');
  const [extraStatusFilter, setExtraStatusFilter] = useState('ALL');

  const matchesExtraFilter = (record: Record<string, unknown>) => {
    const q = extraSearchQuery.trim().toLowerCase();
    const statusVal = String(record.status ?? record.drillType ?? record.permitType ?? '');
    if (extraStatusFilter !== 'ALL' && statusVal !== extraStatusFilter) {
      return false;
    }
    if (!q) return true;
    return Object.values(record).some((v) => String(v ?? '').toLowerCase().includes(q));
  };
  const [extraModalState, setExtraModalState] = useState<{
    open: boolean;
    mode: 'add' | 'edit';
    tabKey: 'fire_systems' | 'fleet_safety' | 'trainings' | 'permits_ptw' | 'ppe_uniforms' | 'emergency_drills';
    initialValues: Record<string, any>;
  }>({
    open: false,
    mode: 'add',
    tabKey: 'fire_systems',
    initialValues: {},
  });

  const getExtraModalConfig = (
    tabKey: 'fire_systems' | 'fleet_safety' | 'trainings' | 'permits_ptw' | 'ppe_uniforms' | 'emergency_drills'
  ): { title: string; fields: ExtraModalField[] } => {
    if (tabKey === 'fire_systems') {
      return {
        title: 'أنظمة الإنذار والحريق',
        fields: [
          { key: 'panelName', label: 'اسم اللوحة', type: 'text', required: true },
          { key: 'loopOrZone', label: 'المنطقة / الحلقة', type: 'text' },
          { key: 'status', label: 'الحالة', type: 'select', options: ['Normal', 'Fault', 'Maintenance'] },
          { key: 'nextServiceDate', label: 'موعد الصيانة القادم', type: 'date' },
        ],
      };
    }
    if (tabKey === 'fleet_safety') {
      return {
        title: 'سلامة الأسطول',
        fields: [
          { key: 'plateOrCode', label: 'رقم اللوحة / الرمز', type: 'text', required: true },
          { key: 'vehicleModel', label: 'الطراز', type: 'text', required: true },
          { key: 'registrationExpiry', label: 'انتهاء الترخيص', type: 'date' },
          { key: 'ready', label: 'جاهزة للتشغيل', type: 'checkbox' },
        ],
      };
    }
    if (tabKey === 'trainings') {
      return {
        title: 'التدريب والسلامة',
        fields: [
          { key: 'courseTitle', label: 'عنوان الدورة', type: 'text', required: true },
          { key: 'attendeesCount', label: 'عدد المتدربين', type: 'number' },
          { key: 'completedDate', label: 'تاريخ التنفيذ', type: 'date' },
          { key: 'renewalDate', label: 'تاريخ التجديد', type: 'date' },
        ],
      };
    }
    if (tabKey === 'permits_ptw') {
      return {
        title: 'تصاريح العمل (PTW)',
        fields: [
          { key: 'permitType', label: 'نوع التصريح', type: 'select', options: ['Hot Work', 'Confined Space', 'LOTO', 'General'] },
          { key: 'zone', label: 'الموقع / المنطقة', type: 'text' },
          { key: 'contractorOrTeam', label: 'المقاول / الفريق', type: 'text' },
          { key: 'status', label: 'الحالة', type: 'select', options: ['Pending', 'Approved', 'Closed', 'Expired'] },
          { key: 'expiresAt', label: 'تاريخ الانتهاء', type: 'date' },
        ],
      };
    }
    if (tabKey === 'ppe_uniforms') {
      return {
        title: 'معدات الحماية والزي',
        fields: [
          { key: 'itemName', label: 'اسم العنصر', type: 'text', required: true },
          { key: 'employeeOrDept', label: 'المستفيد / القسم', type: 'text', required: true },
          { key: 'sizeOrSpec', label: 'المقاس / المواصفة', type: 'text' },
          { key: 'issuedAt', label: 'تاريخ الصرف', type: 'date' },
          { key: 'nextReplacementAt', label: 'موعد الاستبدال', type: 'date' },
        ],
      };
    }
    return {
      title: 'تمارين الطوارئ',
      fields: [
        { key: 'siteName', label: 'الموقع', type: 'text', required: true },
        { key: 'drillType', label: 'نوع التمرين', type: 'select', options: ['Evacuation', 'Fire Alarm', 'Spill'] },
        { key: 'assemblyPoint', label: 'نقطة التجمع', type: 'text' },
          { key: 'durationMinutes', label: 'المدة (دقائق)', type: 'number' },
        { key: 'drillDate', label: 'تاريخ التمرين', type: 'date' },
      ],
    };
  };

  const openAddExtraModal = (
    tabKey: 'fire_systems' | 'fleet_safety' | 'trainings' | 'permits_ptw' | 'ppe_uniforms' | 'emergency_drills'
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    const defaults: Record<string, Record<string, any>> = {
      fire_systems: { panelName: 'Panel-New', loopOrZone: 'Main Zone', status: 'Normal', nextServiceDate: today },
      fleet_safety: { plateOrCode: 'FLT-NEW', vehicleModel: 'Operations Vehicle', registrationExpiry: today, ready: true },
      trainings: { courseTitle: 'HSE Training', attendeesCount: 1, completedDate: today, renewalDate: today },
      permits_ptw: { permitType: 'General', zone: 'Qastal', contractorOrTeam: 'Safety Team', status: 'Pending', expiresAt: today },
      ppe_uniforms: { itemName: 'PPE Item', employeeOrDept: 'Safety Dept', sizeOrSpec: 'Standard', issuedAt: today, nextReplacementAt: today },
      emergency_drills: { siteName: 'Qastal Plant', drillType: 'Evacuation', assemblyPoint: 'Main Gate', durationMinutes: 15, drillDate: today },
    };
    setExtraModalState({ open: true, mode: 'add', tabKey, initialValues: defaults[tabKey] });
  };

  const openEditExtraModal = (
    tabKey: 'fire_systems' | 'fleet_safety' | 'trainings' | 'permits_ptw' | 'ppe_uniforms' | 'emergency_drills',
    item: any
  ) => {
    setExtraModalState({ open: true, mode: 'edit', tabKey, initialValues: { ...item } });
  };

  const exportExtraTabCsv = (
    tabKey: 'fire_systems' | 'fleet_safety' | 'trainings' | 'permits_ptw' | 'ppe_uniforms' | 'emergency_drills',
    rows: Record<string, unknown>[]
  ) => {
    if (!rows.length) return;
    const headers = Array.from(
      rows.reduce((set, row) => {
        Object.keys(row).forEach((k) => set.add(k));
        return set;
      }, new Set<string>())
    );
    const escapeCell = (val: unknown) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };
    const csvLines = [
      headers.map(escapeCell).join(','),
      ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(',')),
    ];
    const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `my-safety-pro-${tabKey}-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  const handleSaveExtraModal = (values: Record<string, any>) => {
    const { mode, tabKey } = extraModalState;
    const prevLog = Array.isArray(values?.auditLog) ? (values.auditLog as AuditEntry[]) : [];
    const auditedRecord = attachAuditMetadata(values ?? {}, {
      isEdit: mode === 'edit',
      actor: 'Nabil Mahawreh',
      previousAuditLog: prevLog,
    });
    const id = values.id || `${tabKey}-${Date.now()}`;

    if (tabKey === 'fire_systems') {
      const allowed: FirePanelEntry['status'][] = ['Normal', 'Fault', 'Maintenance'];
      const status = allowed.includes(values.status) ? values.status : 'Normal';
      const entry: FirePanelEntry = {
        id,
        panelName: String(values.panelName || 'Panel').trim(),
        loopOrZone: String(values.loopOrZone || 'Zone').trim(),
        status,
        nextServiceDate: String(values.nextServiceDate || ''),
      };
      const next = mode === 'add' ? [entry, ...firePanels] : firePanels.map((x) => (x.id === id ? entry : x));
      setFirePanels(next);
      saveExtraTabState('fire_systems', next, 'default');
    } else if (tabKey === 'fleet_safety') {
      const entry: FleetEntry = {
        id,
        plateOrCode: String(values.plateOrCode || 'FLT').trim(),
        vehicleModel: String(values.vehicleModel || 'Vehicle').trim(),
        registrationExpiry: String(values.registrationExpiry || ''),
        ready: Boolean(values.ready),
      };
      const next = mode === 'add' ? [entry, ...fleetVehicles] : fleetVehicles.map((x) => (x.id === id ? entry : x));
      setFleetVehicles(next);
      saveExtraTabState('fleet_safety', next, 'default');
    } else if (tabKey === 'trainings') {
      const entry: TrainingEntry = {
        id,
        courseTitle: String(values.courseTitle || 'Training').trim(),
        attendeesCount: Number(values.attendeesCount) || 0,
        completedDate: String(values.completedDate || ''),
        renewalDate: String(values.renewalDate || ''),
      };
      const next = mode === 'add' ? [entry, ...extraTrainings] : extraTrainings.map((x) => (x.id === id ? entry : x));
      setExtraTrainings(next);
      saveExtraTabState('trainings', next, 'default');
    } else if (tabKey === 'permits_ptw') {
      const allowedTypes: PermitToWorkEntry['permitType'][] = ['Hot Work', 'Confined Space', 'LOTO', 'General'];
      const allowedStatus: PermitToWorkEntry['status'][] = ['Pending', 'Approved', 'Closed', 'Expired'];
      const entry: PermitToWorkEntry = {
        id,
        permitType: allowedTypes.includes(values.permitType) ? values.permitType : 'General',
        zone: String(values.zone || '').trim(),
        contractorOrTeam: String(values.contractorOrTeam || '').trim(),
        status: allowedStatus.includes(values.status) ? values.status : 'Pending',
        expiresAt: String(values.expiresAt || ''),
      };
      const next = mode === 'add' ? [entry, ...permitsPtw] : permitsPtw.map((x) => (x.id === id ? entry : x));
      setPermitsPtw(next);
      saveExtraTabState('permits_ptw', next, 'default');
    } else if (tabKey === 'ppe_uniforms') {
      const entry: PpeUniformEntry = {
        id,
        itemName: String(values.itemName || '').trim(),
        employeeOrDept: String(values.employeeOrDept || '').trim(),
        sizeOrSpec: String(values.sizeOrSpec || '').trim(),
        issuedAt: String(values.issuedAt || ''),
        nextReplacementAt: String(values.nextReplacementAt || ''),
      };
      const next = mode === 'add' ? [entry, ...ppeUniforms] : ppeUniforms.map((x) => (x.id === id ? entry : x));
      setPpeUniforms(next);
      saveExtraTabState('ppe_uniforms', next, 'default');
    } else {
            const allowedDrills: EmergencyDrillEntry['drillType'][] = ['Evacuation', 'Fire Alarm', 'Spill'];
      const normalizedDrillType: EmergencyDrillEntry['drillType'] = allowedDrills.includes(values.drillType) ? values.drillType : 'Evacuation';
      const entry: EmergencyDrillEntry = {
        id,
        siteName: String(values.siteName || '').trim(),
        drillType: normalizedDrillType,
        assemblyPoint: String(values.assemblyPoint || 'Main Gate').trim(),
        durationMinutes: Number(values.durationMinutes) || 0,
        drillDate: String(values.drillDate || ''),
      };
      const next = mode === 'add' ? [entry, ...emergencyDrills] : emergencyDrills.map((x) => (x.id === id ? entry : x));
      setEmergencyDrills(next);
      saveExtraTabState('emergency_drills', next, 'default');
    }

    setExtraModalState((prev) => ({ ...prev, open: false }));
  };

  const handleDeleteExtraTabRecord = (tabKey: string, id: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا السجل؟')) return;
    if (tabKey === 'fire_systems') {
      const next = firePanels.filter((item) => item.id !== id);
      setFirePanels(next);
      saveExtraTabState('fire_systems', next, 'default');
      return;
    }
    if (tabKey === 'fleet_safety') {
      const next = fleetVehicles.filter((item) => item.id !== id);
      setFleetVehicles(next);
      saveExtraTabState('fleet_safety', next, 'default');
      return;
    }
    if (tabKey === 'trainings') {
      const next = extraTrainings.filter((item) => item.id !== id);
      setExtraTrainings(next);
      saveExtraTabState('trainings', next, 'default');
      return;
    }
    if (tabKey === 'permits_ptw') {
      const next = permitsPtw.filter((item) => item.id !== id);
      setPermitsPtw(next);
      saveExtraTabState('permits_ptw', next, 'default');
      return;
    }
    if (tabKey === 'ppe_uniforms') {
      const next = ppeUniforms.filter((item) => item.id !== id);
      setPpeUniforms(next);
      saveExtraTabState('ppe_uniforms', next, 'default');
      return;
    }
    if (tabKey === 'emergency_drills') {
      const next = emergencyDrills.filter((item) => item.id !== id);
      setEmergencyDrills(next);
      saveExtraTabState('emergency_drills', next, 'default');
    }
  };

  const handleEditExtraTabRecord = (tabKey: string, item: any) => {
    if (tabKey === 'fire_systems') {
      const panelName = window.prompt('اسم اللوحة:', item.panelName);
      if (panelName === null) return;
      const status = window.prompt('الحالة (Normal / Fault / Maintenance):', item.status);
      if (status === null) return;
      const allowedFireStatus: FirePanelEntry['status'][] = ['Normal', 'Fault', 'Maintenance'];
      const normalizedStatus = allowedFireStatus.find((s) => s.toLowerCase() === status.trim().toLowerCase()) ?? item.status;
      const next: FirePanelEntry[] = firePanels.map((p) => (p.id === item.id ? { ...p, panelName: panelName.trim() || p.panelName, status: normalizedStatus } : p));
      setFirePanels(next);
      saveExtraTabState('fire_systems', next, 'default');
      return;
    }
    if (tabKey === 'fleet_safety') {
      const plateOrCode = window.prompt('رقم اللوحة / الرمز:', item.plateOrCode);
      if (plateOrCode === null) return;
      const vehicleModel = window.prompt('الطراز:', item.vehicleModel);
      if (vehicleModel === null) return;
      const next = fleetVehicles.map((v) => (v.id === item.id ? { ...v, plateOrCode: plateOrCode.trim() || v.plateOrCode, vehicleModel: vehicleModel.trim() || v.vehicleModel } : v));
      setFleetVehicles(next);
      saveExtraTabState('fleet_safety', next, 'default');
      return;
    }
    if (tabKey === 'trainings') {
      const courseTitle = window.prompt('اسم الدورة:', item.courseTitle);
      if (courseTitle === null) return;
      const countStr = window.prompt('عدد المتدربين:', String(item.attendeesCount ?? 0));
      if (countStr === null) return;
      const next = extraTrainings.map((t) => (t.id === item.id ? { ...t, courseTitle: courseTitle.trim() || t.courseTitle, attendeesCount: Number(countStr) || t.attendeesCount } : t));
      setExtraTrainings(next);
      saveExtraTabState('trainings', next, 'default');
      return;
    }
    if (tabKey === 'permits_ptw') {
      const permitType = window.prompt('نوع التصريح:', item.permitType);
      if (permitType === null) return;
      const status = window.prompt('الحالة (Pending / Approved / Active / Closed):', item.status);
      if (status === null) return;
      const allowedPermitTypes: PermitToWorkEntry['permitType'][] = ['Hot Work', 'Confined Space', 'LOTO', 'General'];
      const normalizedType = allowedPermitTypes.find((t) => t.toLowerCase() === permitType.trim().toLowerCase()) ?? item.permitType;
      const allowedPermitStatus: PermitToWorkEntry['status'][] = ['Closed', 'Pending', 'Approved', 'Expired'];
      const normalizedPermitStatus = allowedPermitStatus.find((s) => s.toLowerCase() === status.trim().toLowerCase()) ?? item.status;
      const next: PermitToWorkEntry[] = permitsPtw.map((x) => (x.id === item.id ? { ...x, permitType: normalizedType, status: normalizedPermitStatus } : x));
      setPermitsPtw(next);
      saveExtraTabState('permits_ptw', next, 'default');
      return;
    }
    if (tabKey === 'ppe_uniforms') {
      const itemName = window.prompt('اسم العنصر:', item.itemName);
      if (itemName === null) return;
      const employeeOrDept = window.prompt('المستفيد / القسم:', item.employeeOrDept);
      if (employeeOrDept === null) return;
      const next = ppeUniforms.map((x) => (x.id === item.id ? { ...x, itemName: itemName.trim() || x.itemName, employeeOrDept: employeeOrDept.trim() || x.employeeOrDept } : x));
      setPpeUniforms(next);
      saveExtraTabState('ppe_uniforms', next, 'default');
      return;
    }
    if (tabKey === 'emergency_drills') {
      const siteName = window.prompt('اسم الموقع:', item.siteName);
      if (siteName === null) return;
      const durationStr = window.prompt('المدة (دقائق):', String(item.durationMinutes ?? 0));
      if (durationStr === null) return;
      const next = emergencyDrills.map((d) => (d.id === item.id ? { ...d, siteName: siteName.trim() || d.siteName, durationMinutes: Number(durationStr) || d.durationMinutes } : d));
      setEmergencyDrills(next);
      saveExtraTabState('emergency_drills', next, 'default');
    }
  };

  const handleAddExtraTabRecord = (
    tabKey:
      | 'fire_systems'
      | 'fleet_safety'
      | 'trainings'
      | 'permits_ptw'
      | 'ppe_uniforms'
      | 'emergency_drills'
  ) => {
    const id = `${tabKey}-${Date.now()}`;
    const today = new Date().toISOString().slice(0, 10);

    if (tabKey === 'fire_systems') {
      const next: FirePanelEntry[] = [
        { id, panelName: 'Qastal Alarm Panel', loopOrZone: 'Qastal', status: 'Normal', nextServiceDate: today },
        ...firePanels,
      ];
      setFirePanels(next);
      saveExtraTabState('fire_systems', next, 'default');
      return;
    }
    if (tabKey === 'fleet_safety') {
      const next: FleetEntry[] = [
        { id, plateOrCode: 'FLT-NEW', vehicleModel: 'Operations Vehicle', registrationExpiry: today, ready: true },
        ...fleetVehicles,
      ];
      setFleetVehicles(next);
      saveExtraTabState('fleet_safety', next, 'default');
      return;
    }
    if (tabKey === 'trainings') {
      const next: TrainingEntry[] = [
        { id, courseTitle: 'HSE Training', attendeesCount: 1, completedDate: today, renewalDate: today },
        ...extraTrainings,
      ];
      setExtraTrainings(next);
      saveExtraTabState('trainings', next, 'default');
      return;
    }
    if (tabKey === 'permits_ptw') {
      const next: PermitToWorkEntry[] = [
        { id, permitType: 'General', zone: 'Qastal', contractorOrTeam: 'Safety Team', status: 'Pending', expiresAt: today },
        ...permitsPtw,
      ];
      setPermitsPtw(next);
      saveExtraTabState('permits_ptw', next, 'default');
      return;
    }
    if (tabKey === 'ppe_uniforms') {
      const next: PpeUniformEntry[] = [
        { id, employeeOrDept: 'Safety Dept', itemName: 'PPE Item', sizeOrSpec: 'Standard', issuedAt: today, nextReplacementAt: today },
        ...ppeUniforms,
      ];
      setPpeUniforms(next);
      saveExtraTabState('ppe_uniforms', next, 'default');
      return;
    }
    const next: EmergencyDrillEntry[] = [
      { id, siteName: 'Qastal', drillType: 'Evacuation', assemblyPoint: 'Main Assembly Point', drillDate: today, durationMinutes: 15 },
      ...emergencyDrills,
    ];
    setEmergencyDrills(next);
    saveExtraTabState('emergency_drills', next, 'default');
  };

  const [isSmartAssistantOpen, setIsSmartAssistantOpen] = useState(false);
  const [hasHydratedTab, setHasHydratedTab] = useState<boolean>(false);
  const [mobileSearch, setMobileSearch] = useState<string>('');
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [safetyRecords, setSafetyRecords] = useState<SafetyRecord[]>([]);
  const [clinicLogs, setClinicLogs] = useState<ClinicEmergencyEntry[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [zones, setZones] = useState<ZoneItem[]>([]);
  const [vehicles, setVehicles] = useState<VehicleInspectionEntry[]>([]);
  const [permits, setPermits] = useState<WorkPermitEntry[]>([]);
  const [alarms, setAlarms] = useState<FireAlarmEntry[]>([]);
  const [risks, setRisks] = useState<RiskAssessmentEntry[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string>('');
  const [isLoadingRecords, setIsLoadingRecords] = useState<boolean>(false);

  const resolvedWorkspaceId = activeWorkspaceId?.trim() || 'default';
  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = window.localStorage.getItem(ACTIVE_TAB_STORAGE_KEY) as ActiveTabKey | null;
      if (saved && ALLOWED_TABS.includes(saved)) {
        setActiveTab(saved);
      }
    } catch {
      // Ignore storage access errors
    } finally {
      setHasHydratedTab(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !hasHydratedTab) return;
    try {
      window.localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, activeTab);
    } catch {
      // Ignore storage quota/access errors
    }
  }, [activeTab, hasHydratedTab]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncOnline = () => setIsOnline(navigator.onLine);
    syncOnline();
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  const refreshRecords = useCallback(async (wsId: string = resolvedWorkspaceId) => {
    setIsLoadingRecords(true);
    try {
      const [safetyRes, clinicRes] = await Promise.all([
        loadSafetyRecords(wsId),
        loadClinicLogs(wsId),
      ]);
      const safeRecords = Array.isArray(safetyRes)
        ? safetyRes
        : ((safetyRes as { records?: unknown[] } | null | undefined)?.records ?? []);
      const safeLogs = Array.isArray(clinicRes)
        ? clinicRes
        : ((clinicRes as { logs?: unknown[] } | null | undefined)?.logs ?? []);
      const localRecs = loadLocalSafetyRecords() as unknown as SafetyRecord[];
      const remoteRecs = asArray<SafetyRecord>(safeRecords);
      const mergedMap = new Map<string, SafetyRecord>();
      for (const r of [...localRecs, ...remoteRecs]) {
        const key = String((r as any)?.id ?? (r as any)?.reference_code ?? '');
        if (key && !mergedMap.has(key)) mergedMap.set(key, r);
      }
      setSafetyRecords(Array.from(mergedMap.values()));
      const localClinicLogs = loadLocalClinicLogs() as unknown as ClinicEmergencyEntry[];
      const remoteClinicLogs = asArray<ClinicEmergencyEntry>(safeLogs);
      const clinicMap = new Map<string, ClinicEmergencyEntry>();
      for (const item of [...localClinicLogs, ...remoteClinicLogs]) {
        const key = String((item as { id?: unknown })?.id ?? '').trim();
        if (key && !clinicMap.has(key)) clinicMap.set(key, item);
      }
      setClinicLogs(Array.from(clinicMap.values()));
    } finally {
      setIsLoadingRecords(false);
    }
  }, [resolvedWorkspaceId]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [deptRows, zoneRows, vehicleRows, permitRows, alarmRows, trainingRows, riskRows] =
          await Promise.all([
            loadDepartments(activeWorkspaceId),
            loadZones(activeWorkspaceId),
            loadVehicleInspections(activeWorkspaceId),
            loadWorkPermits(activeWorkspaceId),
            loadFireAlarms(activeWorkspaceId),
            loadTrainingSessions(activeWorkspaceId),
            loadRiskAssessments(activeWorkspaceId),
          ]);
        if (!active) return;
        const snapshot = normalizeWorkspaceSnapshotRows({
          deptRows,
          zoneRows,
          vehicleRows,
          permitRows,
          alarmRows,
          trainingRows,
          riskRows,
        });
        setDepartments(snapshot.departments as DepartmentItem[]);
        setZones(snapshot.zones as ZoneItem[]);
        setVehicles(snapshot.vehicles as VehicleInspectionEntry[]);
        setPermits(snapshot.permits as WorkPermitEntry[]);
        setAlarms(snapshot.alarms as FireAlarmEntry[]);
        setTrainingSessions(snapshot.trainings as TrainingSessionEntry[]);
        setRisks(snapshot.risks as RiskAssessmentEntry[]);

        const remoteWorkspaces = await loadUserWorkspaces().catch(() => []);
        if (active && Array.isArray(remoteWorkspaces)) {
          setWorkspaces(asArray<WorkspaceItem>(remoteWorkspaces));
        }
        await refreshRecords(resolvedWorkspaceId);
      } catch {
        // Keep safe initial state
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [activeWorkspaceId, resolvedWorkspaceId, supabaseReady, refreshRecords]);

  const handleCloseRecord = async (record: {
    id?: string | number;
    isDemo?: boolean;
    attachments?: unknown[];
  }) => {
    const recordId = String(record?.id ?? '').trim();
    const isDemo = Boolean(record?.isDemo) || recordId.startsWith('demo-');
    if (isDemo) {
      setStatusBanner('ل ا   ي م ك ن   إ غ ل ا ق   أ و   ت ع د ي ل   س ج ل ا ت   ا ل ع ر ض   ا ل ت ج ر ي ب ي   ( D e m o ) .');
      return;
    }
    const attachments = Array.isArray(record?.attachments) ? record.attachments : [];
    if (attachments.length === 0) {
      setStatusBanner('ي ج ب   إ ر ف ا ق   م س ت ن د   أ و   ص و ر ة   إ ث ب ا ت   ق ب ل   إ غ ل ا ق   ا ل س ج ل .');
      return;
    }
    if (!recordId) {
      setStatusBanner('م ع ر ّ ف   ا ل س ج ل   غ ي ر   ص ا ل ح .');
      return;
    }
    try {
      const response = await fetch(`/api/records/${encodeURIComponent(recordId)}/close`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Closed' }),
      });
      if (!response.ok) {
        const details = await response.text().catch(() => '');
        throw new Error(details || `HTTP ${response.status}`);
      }
      setStatusBanner('ت م   إ غ ل ا ق   ا ل س ج ل   ب ن ج ا ح .');
      await refreshRecords(resolvedWorkspaceId);
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      setStatusBanner(rawMessage);
    }
  };
  const handleAddSafety = async (record: Record<string, unknown>) => {
    try {
      const result = await addSafetyRecord({
        ...record,
        workspace_id: activeWorkspaceId ?? resolvedWorkspaceId,
      } as Parameters<typeof addSafetyRecord>[0]);
      setSafetyRecords(asArray<SafetyRecord>(extractSafetyRecords(result)));
      setStatusBanner(t.common?.savedSuccess || 'تم الحفظ بنجاح.');
    } catch {
      const hazard = String(record.hazard ?? record.hazard_title ?? record.title ?? 'بلاغ سلامة');
      const zone = String(record.zone ?? record.zone_name ?? record.location ?? 'عام');
      const action = String(record.action ?? record.corrective_action ?? 'إجراء تصحيحي');
      const severity = String(record.severity ?? 'medium');
      const status = String(record.status ?? 'open');

      const saved = saveSafetyRecordLocally({
        code: typeof record.code === 'string' ? record.code : (typeof record.reference_code === 'string' ? record.reference_code : undefined),
        hazard,
        zone,
        action,
        severity,
        status,
      });

      const fallbackRecord = {
        id: saved.id,
        reference_code: saved.id,
        hazard_title: hazard,
        zone_name: zone,
        severity,
        status,
        corrective_action: action,
        created_at: new Date().toISOString(),
      } as unknown as SafetyRecord;

      setSafetyRecords((prev) => [fallbackRecord, ...prev]);
      setStatusBanner('تم التصدير.');
    }
  };

  const handleChangeSafetyStatus = useCallback(
    async (
      id: string,
      status: SafetyRecord['status'],
      closureProof?: Parameters<typeof updateSafetyStatus>[3]
    ) => {
      const result = await updateSafetyStatus(
        id,
        status as Parameters<typeof updateSafetyStatus>[1],
        activeWorkspaceId ?? resolvedWorkspaceId,
        closureProof
      );
      if (Array.isArray(result)) {
        setSafetyRecords(result as unknown as SafetyRecord[]);
      } else if (result && typeof result === 'object' && 'id' in result) {
        const updated = result as unknown as SafetyRecord;
        setSafetyRecords((prev) =>
          prev.map((row) => (String((row as any)?.id) === String(id) ? { ...row, ...updated } : row))
        );
      } else {
        await refreshRecords(resolvedWorkspaceId);
      }
      try {
        await logAudit({ action: 'upsert', entityType: 'safety_record', entityId: id });
      } catch {}
      setStatusBanner(t.common?.updatedSuccess || 'تم التحديث بنجاح.');
    },
    [activeWorkspaceId, resolvedWorkspaceId, refreshRecords, t]
  );

  const handleDeleteSafety = useCallback(async (id: string) => {
    const result = await deleteSafetyRecord(id, activeWorkspaceId ?? resolvedWorkspaceId);
    setSafetyRecords(asArray<SafetyRecord>(extractSafetyRecords(result)));
    setStatusBanner(t.common?.deletedSuccess || 'تم الحذف بنجاح.');
  }, [activeWorkspaceId, resolvedWorkspaceId, t]);

  useEffect(() => {
    const onDeleteRecordEvent = (event: Event) => {
      const id = (event as CustomEvent<{ id?: string }>).detail?.id;
      if (!id) return;
      void handleDeleteSafety(id);
    };
    const onStatusChangeEvent = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          id?: string;
          status?: SafetyRecord['status'];
          closureProof?: Parameters<typeof updateSafetyStatus>[3];
        }>
      ).detail;
      if (!detail?.id || !detail?.status) return;
      void handleChangeSafetyStatus(detail.id, detail.status, detail.closureProof).catch((err) => {
        setStatusBanner(
          err instanceof Error ? err.message : 'تعذر إتمام العملية.'
        );
      });
    };
    window.addEventListener('safety-record-delete', onDeleteRecordEvent as EventListener);
    window.addEventListener('safety-record-status-change', onStatusChangeEvent as EventListener);
    return () => {
      window.removeEventListener('safety-record-delete', onDeleteRecordEvent as EventListener);
      window.removeEventListener('safety-record-status-change', onStatusChangeEvent as EventListener);
    };
  }, [handleChangeSafetyStatus, handleDeleteSafety]);

  const handleAddClinic = async (entry: ClinicEmergencyEntry) => {
    const result = await addClinicLog(entry, activeWorkspaceId ?? resolvedWorkspaceId);
    setClinicLogs(asArray<ClinicEmergencyEntry>(extractClinicLogs(result)));
    setStatusBanner(t.common?.savedSuccess || 'تم الحفظ بنجاح.');
  };

  const handleChangeClinicStatus = async (id: string, status: ClinicEmergencyEntry['status']) => {
    const result = await updateClinicStatus(
      id,
      status as Parameters<typeof updateClinicStatus>[1],
      activeWorkspaceId ?? resolvedWorkspaceId
    );
    setClinicLogs(asArray<ClinicEmergencyEntry>(extractClinicLogs(result)));
    try { await logAudit({ action: 'upsert', entityType: 'safety_record', entityId: id }); } catch {}
    setStatusBanner(t.common?.updatedSuccess || 'تم التحديث بنجاح.');
  };

  const handleDeleteClinic = async (id: string) => {
    const result = await deleteClinicLog(id, activeWorkspaceId ?? resolvedWorkspaceId);
    setClinicLogs(asArray<ClinicEmergencyEntry>(extractClinicLogs(result)));
    setStatusBanner(t.common?.deletedSuccess || 'تم الحذف بنجاح.');
  };

  const handleSaveDepartments = (items: DepartmentItem[]) => {
    setDepartments(items);
    void saveDepartments(items);
    setStatusBanner('تم الحفظ بنجاح.');
  };

  const handleSaveZones = (items: ZoneItem[]) => {
    setZones(items);
    void saveZones(items);
    setStatusBanner('تم التحديث بنجاح.');
  };

  const handleSaveVehicles = (items: VehicleInspectionEntry[]) => {
    setVehicles(items);
    void saveVehicleInspections(items);
    setStatusBanner('تم الحذف بنجاح.');
  };

  const handleSavePermits = (items: WorkPermitEntry[]) => {
    setPermits(items);
    void saveWorkPermits(items);
    setStatusBanner('تعذر إتمام العملية.');
  };

  const handleSaveAlarms = (items: FireAlarmEntry[]) => {
    setAlarms(items);
    void saveFireAlarms(items);
    setStatusBanner('تم التحديث بنجاح.');
  };

  const handleSaveTrainings = (items: TrainingSessionEntry[]) => {
    setTrainingSessions(items);
    void saveTrainingSessions(items);
    setStatusBanner('تعذر تحديث السجل.');
  };

  const handleSaveRisks = (items: RiskAssessmentEntry[]) => {
    setRisks(items);
    void saveRiskAssessments(items);
    setStatusBanner('تعذر حفظ السجل.');
  };

  const openSafetyHazardComposer = useCallback(() => {
    setActiveTab('safety_risk');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('safety-quick-add', { detail: { type: 'hazard' } }));
    }
  }, []);

  const openEquipmentSection = useCallback((section: EquipmentQuickSection) => {
    setActiveTab('permits_equipment');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('safety-quick-section', { detail: { section } }));
      if (section === 'qr') {
        setQrOpenNonce((prev) => prev + 1);
        window.dispatchEvent(new CustomEvent('safety-quick-qr'));
      }
    }
  }, []);

  const navItems: { key: ActiveTabKey; label: string; icon: any }[] = [
  { key: 'safety_risk', label: locale === 'ar' ? '\u0633\u062c\u0644 \u0627\u0644\u0645\u062e\u0627\u0637\u0631 \u0648\u0627\u0644\u062a\u0641\u062a\u064a\u0634' : 'Safety Risk & Inspection', icon: ShieldAlert },
  { key: 'clinic_emergency', label: locale === 'ar' ? '\u0627\u0644\u0639\u064a\u0627\u062f\u0629 \u0648\u0627\u0644\u0637\u0648\u0627\u0631\u0626' : 'Clinic & Emergency', icon: Siren },
  { key: 'evacuation_plan', label: locale === 'ar' ? '\u062e\u0637\u0629 \u0627\u0644\u0625\u062e\u0644\u0627\u0621 \u0648\u0627\u0644\u0637\u0648\u0627\u0631\u0626' : 'Evacuation Plan', icon: BellRing },
  { key: 'permits_equipment', label: locale === 'ar' ? '\u0627\u0644\u062a\u0635\u0627\u0631\u064a\u062d \u0648\u0627\u0644\u0645\u0639\u062f\u0627\u062a' : 'Permits & Equipment', icon: Flame },
  { key: 'training_awareness', label: locale === 'ar' ? '\u0627\u0644\u062a\u062f\u0631\u064a\u0628 \u0648\u0627\u0644\u062a\u0648\u0639\u064a\u0629' : 'Training & Awareness', icon: GraduationCap },
  { key: 'risk_analysis', label: locale === 'ar' ? '\u062a\u062d\u0644\u064a\u0644 \u0627\u0644\u0645\u062e\u0627\u0637\u0631' : 'Risk Analysis', icon: BarChart3 },
  { key: 'ready_forms', label: locale === 'ar' ? '\u0627\u0644\u0646\u0645\u0627\u0630\u062c \u0627\u0644\u062c\u0627\u0647\u0632\u0629' : 'Ready Forms', icon: FileCheck },
  { key: 'settings_zones', label: locale === 'ar' ? '\u0627\u0644\u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0648\u0627\u0644\u0645\u0648\u0627\u0642\u0639' : 'Settings & Zones', icon: Settings },
];

  const activeNavLabel = navItems.find((n) => n.key === activeTab)?.label ?? '';
  const activeWorkspaceLabel = workspaces.find((w) => w.id === activeWorkspaceId)?.name;

  const openSafetyCount = useMemo(
    () =>
      (Array.isArray(safetyRecords) ? safetyRecords : []).filter((r: any) =>
        ['open', 'in_progress', 'in progress', 'مفتوح', 'قيد المعالجة'].includes(
          String(r?.status ?? '').toLowerCase()
        )
      ).length,
    [safetyRecords]
  );

  const activePermitsCount = useMemo(() => {
    const list = Array.isArray(permits) ? permits : [];
    const activeOnes = list.filter(
      (p: any) => !['closed', 'cancelled', 'canceled', 'مغلق', 'ملغي'].includes(String(p?.status ?? '').toLowerCase())
    );
    return activeOnes.length > 0 ? activeOnes.length : list.length;
  }, [permits]);

  const filteredMobileSafetyRecords = useMemo(() => {
    const q = mobileSearch.trim().toLowerCase();
    const list = Array.isArray(safetyRecords) ? safetyRecords : [];
    if (!q) return list;
    return list.filter((r: any) =>
      [r?.reference_code, r?.zone_name, r?.hazard_title, r?.corrective_action, r?.status, r?.severity]
        .map((v) => String(v ?? '').toLowerCase())
        .join(' ')
        .includes(q)
    );
  }, [safetyRecords, mobileSearch]);

  const myTasksItems = useMemo<MobileTimelineItem[]>(() => {
    const openRecs = (Array.isArray(safetyRecords) ? safetyRecords : [])
      .filter((r: any) => !['closed', 'مغلق'].includes(String(r?.status ?? '').toLowerCase()))
      .slice(0, 4)
      .map((r: any, i: number) => ({
        id: String(r?.id ?? `rec-${i}`),
        time: r?.created_at
          ? new Date(r.created_at).toLocaleTimeString('ar-JO', { hour: '2-digit', minute: '2-digit' })
          : '08:30',
      title: String(r?.hazard_title || r?.reference_code || '\u0628\u0644\u0627\u063a \u0633\u0644\u0627\u0645\u0629'),
      meta: `${formatTaskZoneAr(r?.zone_name)} \u2022 ${formatTaskStatusAr(r?.status)}`,
        tone: 'alert' as const,
      }));
    return openRecs;
  }, [safetyRecords]);

  const orgLogsItems = useMemo<MobileTimelineItem[]>(() => {
    const clinicRows = (Array.isArray(clinicLogs) ? clinicLogs : []).slice(0, 3).map((c: any, i: number) => ({
      id: String(c?.id ?? `clinic-${i}`),
      time: '09:15',
      title: `\u062d\u0627\u0644\u0629 \u0639\u064a\u0627\u062f\u0629 \u2022 ${c?.worker_name || c?.case_type || "\u0632\u064a\u0627\u0631\u0629 \u0639\u064a\u0627\u062f\u0629"}`,
      meta: formatTaskStatusAr(c?.status) || '\u0645\u0641\u062a\u0648\u062d',
      tone: 'info' as const,
    }));
    const permitRows = (Array.isArray(permits) ? permits : []).slice(0, 2).map((p: any, i: number) => ({
      id: String(p?.id ?? `permit-${i}`),
      time: '08:00',
      title: `ت ص ر ي ح   ع م ل • ${p?.permit_number || p?.title || 'PTW'}`,
      meta: `${formatTaskZoneAr(p?.zone_name)} • ${formatTaskStatusAr(p?.status || 'م ف ت و ح')}`,
      tone: 'ok' as const,
    }));
    return [...permitRows, ...clinicRows];
  }, [clinicLogs, permits]);

  const topShortcuts: MobileQuickAction[] = [
    { id: 'hazard', label: 'بلاغ خطر', badge: '!', onClick: openSafetyHazardComposer },
    { id: 'qr', label: 'رمز QR', badge: 'QR', onClick: () => openEquipmentSection('qr') },
    { id: 'inspect', label: 'فحص ميداني', badge: 'INSP', onClick: () => setActiveTab('risk_analysis') },
    { id: 'clinic', label: 'العيادة', badge: '+', onClick: () => setActiveTab('clinic_emergency') },
    { id: 'permits', label: pickLocale(locale, 'التصاريح والمعدات', 'Permits & Equipment'), badge: 'PTW', onClick: () => openEquipmentSection('permits') },
  ];

  const moduleTiles: MobileQuickAction[] = [
    { id: 'evac', label: 'الإخلاء', badge: 'EVAC', onClick: () => setActiveTab('evacuation_plan') },
    { id: 'audit', label: 'التدقيق', badge: 'AUD', onClick: () => setActiveTab('ready_forms') },
    { id: 'ppe', label: 'معدات الوقاية', badge: 'PPE', onClick: () => openEquipmentSection('vehicles') },
    { id: 'alarms', label: 'الإنذار', badge: 'ALM', onClick: () => openEquipmentSection('alarms') },
    { id: 'training', label: 'التدريب', badge: 'TRN', onClick: () => setActiveTab('training_awareness') },
    { id: 'analysis', label: pickLocale(locale, 'تحليل المخاطر', 'Risk Analysis'), badge: 'RSK', onClick: () => setActiveTab('risk_analysis') },
    { id: 'forms', label: 'النماذج', badge: 'FRM', onClick: () => setActiveTab('ready_forms') },
    { id: 'settings', label: 'الإعدادات', badge: 'SET', onClick: () => setActiveTab('settings_zones') },
  ];

  const activeMobileNav: MobileNavItem['id'] =
    activeTab === 'permits_equipment'
      ? 'permits'
      : activeTab === 'evacuation_plan'
        ? 'map'
        : activeTab === 'risk_analysis'
          ? 'reports'
          : activeTab === 'settings_zones' || activeTab === 'ready_forms'
            ? 'more'
            : 'home';

  const mobileNavItems: MobileNavItem[] = [
    { id: 'home', label: 'الرئيسية', onClick: () => setActiveTab('safety_risk') },
    { id: 'permits', label: pickLocale(locale, 'التصاريح والمعدات', 'Permits & Equipment'), onClick: () => openEquipmentSection('permits') },
    { id: 'map', label: 'الخريطة', onClick: () => setActiveTab('evacuation_plan') },
    { id: 'reports', label: 'التقارير', onClick: () => setActiveTab('risk_analysis') },
    { id: 'more', label: 'المزيد', onClick: () => setActiveTab('ready_forms') },
  ];

  const renderActiveTabContent = (recordsForSafety: SafetyRecord[]) => (
    <TabErrorBoundary tabName={activeNavLabel}>
{activeTab === 'safety_risk' && (
        <SafetyRecordsTab
          records={recordsForSafety as any}
          workspaceId={resolvedWorkspaceId}
          onAddRecord={handleAddSafety as any}
          onSaveRecord={handleAddSafety as any}
          onRefresh={() => refreshRecords(resolvedWorkspaceId)}
          isLoading={isLoadingRecords}
        />
      )}
      {activeTab === 'permits_equipment' && (
        <PermitsEquipmentTab
              locale={locale}
          departments={departments}
          zones={zones}
          vehicles={vehicles}
          onSaveVehicles={handleSaveVehicles}
          permits={permits}
          onSavePermits={handleSavePermits}
          alarms={alarms}
          onSaveAlarms={handleSaveAlarms}
          qrOpenNonce={qrOpenNonce}
        />
      )}
      {activeTab === 'evacuation_plan' && <EvacuationPlanTab />}
      {activeTab === 'clinic_emergency' && (
        <ClinicEmergencyTab
          logs={clinicLogs}
          onAddLog={handleAddClinic}
          onUpdateStatus={handleChangeClinicStatus}
          onDeleteLog={handleDeleteClinic}
        />
      )}
      {activeTab === 'risk_analysis' && (
        <RiskAnalysisTab
          departments={departments}
          zones={zones}
          assessments={risks}
          onSaveAssessments={handleSaveRisks}
        />
      )}
      {activeTab === 'training_awareness' && (
        <TrainingAwarenessTab
          departments={departments}
          zones={zones}
          sessions={trainingSessions}
          onSaveSessions={handleSaveTrainings}
        />
      )}
      {activeTab === 'ready_forms' && <ReadyFormsHubTab />}
      {activeTab === 'settings_zones' && (
        <SettingsZonesTab
          departments={departments}
          onSaveDepartments={handleSaveDepartments}
          zones={zones}
          onSaveZones={handleSaveZones}
        />
      )}
          {activeTab === 'inspections' && (<><div className="mb-3 flex justify-end" dir="rtl"><button type="button" onClick={() => exportRowsToCsv('inspections', inspections as unknown as Record<string, unknown>[])} className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700">تصدير CSV</button></div><ReportExportBar
              title="ملخص التفتيش الميداني"
              count={inspections.length}
              filePrefix="inspections"
              extraNote="UTF-8 BOM"
              onExport={() => exportRowsToCsv('inspections-report', inspections as unknown as Record<string, unknown>[])}
            />
            <InspectionsTab
              items={inspections}
              onAdd={(entry: InspectionEntry) => setInspections((prev) => [entry, ...prev])}
            />
            <PrintReportFooter referenceCode="v1.0.1-print-unified" />
          </>)}
          {activeTab === 'clinic_fefo' && (<div><div className="mb-3 flex justify-end" dir="rtl"><button type="button" onClick={() => exportRowsToCsv('clinic-fefo', clinicFefoItems as unknown as Record<string, unknown>[])} className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700">تصدير CSV</button></div><ReportExportBar
              title="ملخص مخزون العيادة FEFO"
              count={clinicFefoItems.length}
              filePrefix="clinic-fefo"
              extraNote="UTF-8 BOM"
              onExport={() => exportRowsToCsv('clinic-fefo-report', clinicFefoItems as unknown as Record<string, unknown>[])}
            />
            <ClinicFefoTab items={clinicFefoItems} /><PrintReportFooter referenceCode="v1.0.1-print-unified" /></div>)}
          {activeTab === 'fire_systems' && <FireSystemsTab panels={firePanels.filter((x) => matchesExtraFilter(x as unknown as Record<string, unknown>))} onAdd={() => openAddExtraModal('fire_systems')} onEdit={(item) => openEditExtraModal('fire_systems', item)} onDelete={(id) => handleDeleteExtraTabRecord('fire_systems', id)} />}
          {activeTab === 'fleet_safety' && <FleetSafetyTab vehicles={fleetVehicles.filter((x) => matchesExtraFilter(x as unknown as Record<string, unknown>))} onAdd={() => openAddExtraModal('fleet_safety')} onEdit={(item) => openEditExtraModal('fleet_safety', item)} onDelete={(id) => handleDeleteExtraTabRecord('fleet_safety', id)} />}
          {activeTab === 'trainings' && <TrainingsTab sessions={extraTrainings} onAdd={() => openAddExtraModal('trainings')} onEdit={(item) => openEditExtraModal('trainings', item)} onDelete={(id) => handleDeleteExtraTabRecord('trainings', id)} />}
          {activeTab === 'permits_ptw' && <PermitsPtwTab permits={permitsPtw.filter((x) => matchesExtraFilter(x as unknown as Record<string, unknown>))} onAdd={() => openAddExtraModal('permits_ptw')} onEdit={(item) => openEditExtraModal('permits_ptw', item)} onDelete={(id) => handleDeleteExtraTabRecord('permits_ptw', id)} />}
          {activeTab === 'ppe_uniforms' && <PpeUniformsTab entries={ppeUniforms} onAdd={() => openAddExtraModal('ppe_uniforms')} onEdit={(item) => openEditExtraModal('ppe_uniforms', item)} onDelete={(id) => handleDeleteExtraTabRecord('ppe_uniforms', id)} />}
          {activeTab === 'emergency_drills' && <EmergencyDrillsTab drills={emergencyDrills.filter((x) => matchesExtraFilter(x as unknown as Record<string, unknown>))} onAdd={() => openAddExtraModal('emergency_drills')} onEdit={(item) => openEditExtraModal('emergency_drills', item)} onDelete={(id) => handleDeleteExtraTabRecord('emergency_drills', id)} />}
    </TabErrorBoundary>
  );

  return (
    <>
      <MobileOneHandedShell
        siteName={activeWorkspaceLabel || 'الشركة التجارية للمواد الأساسية - القسطل'}
        isOnline={isOnline}
        activePermitsCount={activePermitsCount}
            siteStatusLabel={openSafetyCount > 0 ? `${openSafetyCount} م ف ت و ح` : 'م غ ل ق'}
            shiftLabel={isAr ? 'الوردية الصباحية' : 'Day Shift'}
        searchValue={mobileSearch}
        onSearchChange={setMobileSearch}
        onNewPermit={() => {
          openEquipmentSection('permits');
          window.dispatchEvent(new CustomEvent('safety-quick-add', { detail: { type: 'permit' } }));
        }}
        onEmergencyReport={() => {
          setActiveTab('clinic_emergency');
          window.dispatchEvent(new CustomEvent('safety-quick-emergency'));
        }}
        topShortcuts={topShortcuts}
        moduleTiles={moduleTiles}
        myTasks={myTasksItems}
        orgLogs={orgLogsItems}
        activeNav={activeMobileNav}
        navItems={mobileNavItems}
      >
        <div className="mb-2 md:hidden">
          <MobileNavMenu
            workspaceLabel={activeWorkspaceLabel}
            onOpenPermit={() => openEquipmentSection('permits')}
            onOpenReports={() => setActiveTab('risk_analysis')}
            onOpenShiftHandover={openSafetyHazardComposer}
          />
        </div>

        {statusBanner && (
          <div className="flex items-center justify-between rounded-xl border border-[#6ba8c2] bg-[#d6ebf5] px-3.5 py-2 text-sm font-medium text-cyan-950">
            <span>{statusBanner}</span>
            <button type="button" onClick={() => setStatusBanner('')} className="text-cyan-700">
              •
            </button>
          </div>
        )}
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
          {renderActiveTabContent(filteredMobileSafetyRecords)}
        </div>
      </MobileOneHandedShell>

      <main dir={isAr ? 'rtl' : 'ltr'} className="ui-surface hidden min-h-screen p-4 pb-24 md:block md:p-6">
        <div className="mx-auto mb-2 flex max-w-7xl items-center justify-end px-1">
          <button
            type="button"
            onClick={() => setIsSmartAssistantOpen(true)}
            className="rounded-lg border border-sky-500/40 bg-sky-950/70 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-900/70"
          >
            فحص ذكي
          </button>
        </div>
        <SyncQueueBar />
        <div className="mx-auto max-w-7xl space-y-5">
          <header className="min-w-0 max-w-full overflow-visible rounded-2xl border border-cyan-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 border-b border-cyan-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                <div className="shrink-0 rounded-xl p-1">
                  <BrandLogo compact />
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="line-clamp-2 text-base font-bold leading-snug text-cyan-950 sm:truncate sm:text-xl">
                    {locale === 'ar' ? '\u0645\u0646\u0635\u0629 \u0633\u0644\u0627\u0645\u062a\u064a \u0627\u0644\u0645\u064a\u062f\u0627\u0646\u064a\u0629 \u0648\u0627\u0644\u0635\u062d\u0629 \u0627\u0644\u0645\u0647\u0646\u064a\u0629' : 'Safety & HSE Platform'}
                  </h1>
                  <p className="line-clamp-2 text-sm sm:text-sm leading-tight text-cyan-700 sm:truncate sm:text-sm">
                    {locale === 'ar' ? dict.appSubtitle : 'Unified light-cyan HSE workspace'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {workspaces.length > 0 && (
                  <select
                    value={activeWorkspaceId ?? ''}
                    onChange={(e) => setActiveWorkspaceId(e.target.value || null)}
                    className="max-w-full shrink-0 rounded-xl border border-cyan-300 bg-cyan-50 px-3 py-2 text-sm font-medium text-cyan-950"
                  >
                    <option value="">{isAr ? '\u0627\u0644\u0643\u0644 / \u063a\u064a\u0631 \u0645\u062d\u062f\u062f' : 'All / Unassigned'}</option>
                    {workspaces.map((ws) => (
                      <option key={ws.id} value={ws.id}>
                        {ws.name}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={toggleLocale}
                  aria-label={locale === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
                  className="inline-flex shrink-0 items-center rounded-xl border border-cyan-300 bg-white px-3 py-1.5 text-sm font-bold text-cyan-950 whitespace-nowrap hover:bg-cyan-50"
                >
                  {locale === 'ar' ? 'EN' : 'العربية'}
                </button>
              </div>
            </div>

            <nav className="no-scrollbar mt-3 flex min-w-0 max-w-full flex-nowrap items-center gap-2 overflow-x-auto scroll-px-2 px-2 pb-1">
              {navItems.map((item) => {
                const selected = activeTab === item.key;
                const IconComp = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveTab(item.key)}
                    className={`inline-flex min-h-[2.5rem] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                      selected
                        ? 'bg-[#0369a1] text-white shadow-sm shadow-cyan-200'
                        : 'border border-[#6ba8c2] bg-[#d6ebf5] text-[#0b2e3d] hover:bg-[#bfe0ef]'
                    }`}
                  >
                    {IconComp ? <IconComp className="h-5 w-5 shrink-0" /> : null}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
        <div className="mt-3 flex justify-end">
          <LanguageSwitcher />
        </div>
      </header>
          {statusBanner && (
            <div className="ui-card flex items-center justify-between px-4 py-2.5 text-sm font-medium text-slate-800">
              <span>{statusBanner}</span>
              <button
                type="button"
                onClick={() => setStatusBanner('')}
                className="text-slate-500 transition hover:text-slate-900"
              >
                ✕
              </button>
            </div>
          )}

          <section className="ui-card p-4 md:p-6">
            {renderActiveTabContent(safetyRecords)}
          </section>
        
      <SmartAssistantModal
        isOpen={isSmartAssistantOpen}
        onClose={() => setIsSmartAssistantOpen(false)}
        workspaceId={resolvedWorkspaceId}
        onAfterRepair={() => {
          void refreshRecords(resolvedWorkspaceId);
        }}
      />
</div>
        <OneHandSafetyBar
          activeTab={activeTab as any}
          onSelectTab={(tab: string) => setActiveTab(tab as any)}
          openCount={openSafetyCount}
        />
      {/* Smart Safety AI Drawer (Global Ready - Nabil Mahmoud Abdullah Mahawreh) */}
      <section className="print:hidden mt-6">
        <SafetyAiChatDrawer
          workspaceId={resolvedWorkspaceId}
          contextTab={typeof activeTab === 'string' ? activeTab : 'inspections'}
        />
      </section>
      </main>
    </>
  );
}






