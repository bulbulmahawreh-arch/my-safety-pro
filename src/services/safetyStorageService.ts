import { SafetyRecord, ClinicEmergencyEntry } from '../types/safety';
import { getSupabaseClient } from '../lib/supabase';

const SAFETY_STORAGE_KEY = 'my_safety_pro_records_v1';
const CLINIC_STORAGE_KEY = 'my_safety_pro_clinic_logs_v1';

const DEFAULT_SAFETY_RECORDS: SafetyRecord[] = [
  {
    id: 'rec-101',
    createdAt: new Date().toISOString().slice(0, 10),
    referenceCode: 'SAF-2026-101',
    zoneName: 'Zone A - Packaging & Loading',
    hazardTitle: 'كابل أرضي مكشوف بالقرب من ممر المشاة',
    severity: 'High',
    status: 'Open',
    correctiveAction: 'تركيب واقي كابلات أرضي وتخطيط حدود الممر باللون الأصفر',
  },
  {
    id: 'rec-102',
    createdAt: new Date().toISOString().slice(0, 10),
    referenceCode: 'SAF-2026-102',
    zoneName: 'Zone B - Storage & Racks',
    hazardTitle: 'فحص استقامة الطبليات على الرفوف العلوية',
    severity: 'Medium',
    status: 'In Progress',
    correctiveAction: 'إعادة ترتيب الحمولة والتأكد من إحكام التغليف البلاستيكي',
  },
  {
    id: 'rec-103',
    createdAt: new Date().toISOString().slice(0, 10),
    referenceCode: 'SAF-2026-103',
    zoneName: 'Zone C - Main Corridor',
    hazardTitle: 'إعاقة جزئية أمام طفاية الحريق اليدوية',
    severity: 'Critical',
    status: 'Open',
    correctiveAction: 'إزالة العوائق فوراً وتثبيت لوحة إرشادية واضحة لموقع الطفاية',
  },
];

const DEFAULT_CLINIC_LOGS: ClinicEmergencyEntry[] = [
  {
    id: 'cln-201',
    createdAt: new Date().toISOString().slice(0, 10),
    caseCode: 'CLN-2026-201',
    incidentType: 'First Aid',
    locationZone: 'Zone A - Workshop',
    summary: 'خدش سطحي بسيط في الإصبع أثناء التعامل مع الأدوات اليدوية',
    firstAidGiven: 'تطهير الجرح، وضع ضماد معقم، ومتابعة الحالة',
    status: 'Resolved',
  },
  {
    id: 'cln-202',
    createdAt: new Date().toISOString().slice(0, 10),
    caseCode: 'CLN-2026-202',
    incidentType: 'Emergency Drill',
    locationZone: 'نقطة التجمع الرئيسية (Assembly Point)',
    summary: 'تمرين إخلاء ربع سنوي وفحص سرعة استجابة فريق الإسعاف',
    firstAidGiven: 'التحقق من جاهزية حقيبة الطوارئ وتسجيل زمن الوصول (دقيقتان)',
    status: 'Resolved',
  },
];

export async function loadSafetyRecords(): Promise<{ records: SafetyRecord[]; source: 'supabase' | 'local' }> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('safety_records')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      const mapped: SafetyRecord[] = data.map((row) => ({
        id: row.id,
        createdAt: row.created_at ? String(row.created_at).slice(0, 10) : '',
        referenceCode: row.reference_code,
        zoneName: row.zone_name,
        hazardTitle: row.hazard_title,
        severity: row.severity,
        status: row.status,
        correctiveAction: row.corrective_action ?? '',
        piAuthRef: row.pi_auth_ref ?? undefined,
      }));
      if (mapped.length > 0) {
        saveLocalSafety(mapped);
        return { records: mapped, source: 'supabase' };
      }
    }
  }

  return { records: readLocalSafety(), source: 'local' };
}

export async function addSafetyRecord(record: SafetyRecord): Promise<{ synced: boolean; records: SafetyRecord[] }> {
  const current = readLocalSafety();
  const updated = [record, ...current];
  saveLocalSafety(updated);

  const client = getSupabaseClient();
  if (!client) {
    return { synced: false, records: updated };
  }

  const { error } = await client.from('safety_records').insert({
    reference_code: record.referenceCode,
    zone_name: record.zoneName,
    hazard_title: record.hazardTitle,
    severity: record.severity,
    status: record.status,
    corrective_action: record.correctiveAction,
    pi_auth_ref: record.piAuthRef ?? null,
  });

  return { synced: !error, records: updated };
}

export async function updateSafetyStatus(
  id: string,
  status: SafetyRecord['status']
): Promise<{ synced: boolean; records: SafetyRecord[] }> {
  const current = readLocalSafety();
  const updated = current.map((r) => (r.id === id ? { ...r, status } : r));
  saveLocalSafety(updated);

  const client = getSupabaseClient();
  if (!client) return { synced: false, records: updated };

  const { error } = await client.from('safety_records').update({ status }).eq('id', id);
  return { synced: !error, records: updated };
}

export async function deleteSafetyRecord(id: string): Promise<SafetyRecord[]> {
  const current = readLocalSafety();
  const updated = current.filter((r) => r.id !== id);
  saveLocalSafety(updated);

  const client = getSupabaseClient();
  if (client) {
    await client.from('safety_records').delete().eq('id', id);
  }
  return updated;
}

export async function loadClinicLogs(): Promise<{ logs: ClinicEmergencyEntry[]; source: 'supabase' | 'local' }> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from('clinic_emergency_logs')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      const mapped: ClinicEmergencyEntry[] = data.map((row) => ({
        id: row.id,
        createdAt: row.created_at ? String(row.created_at).slice(0, 10) : '',
        caseCode: row.case_code,
        incidentType: row.incident_type,
        locationZone: row.location_zone,
        summary: row.summary,
        firstAidGiven: row.first_aid_given ?? '',
        status: row.status,
        piAuthRef: row.pi_auth_ref ?? undefined,
      }));
      if (mapped.length > 0) {
        saveLocalClinic(mapped);
        return { logs: mapped, source: 'supabase' };
      }
    }
  }

  return { logs: readLocalClinic(), source: 'local' };
}

export async function addClinicLog(entry: ClinicEmergencyEntry): Promise<{ synced: boolean; logs: ClinicEmergencyEntry[] }> {
  const current = readLocalClinic();
  const updated = [entry, ...current];
  saveLocalClinic(updated);

  const client = getSupabaseClient();
  if (!client) {
    return { synced: false, logs: updated };
  }

  const { error } = await client.from('clinic_emergency_logs').insert({
    case_code: entry.caseCode,
    incident_type: entry.incidentType,
    location_zone: entry.locationZone,
    summary: entry.summary,
    first_aid_given: entry.firstAidGiven,
    status: entry.status,
    pi_auth_ref: entry.piAuthRef ?? null,
  });

  return { synced: !error, logs: updated };
}

export async function updateClinicStatus(
  id: string,
  status: ClinicEmergencyEntry['status']
): Promise<{ synced: boolean; logs: ClinicEmergencyEntry[] }> {
  const current = readLocalClinic();
  const updated = current.map((l) => (l.id === id ? { ...l, status } : l));
  saveLocalClinic(updated);

  const client = getSupabaseClient();
  if (!client) return { synced: false, logs: updated };

  const { error } = await client.from('clinic_emergency_logs').update({ status }).eq('id', id);
  return { synced: !error, logs: updated };
}

export async function deleteClinicLog(id: string): Promise<ClinicEmergencyEntry[]> {
  const current = readLocalClinic();
  const updated = current.filter((l) => l.id !== id);
  saveLocalClinic(updated);

  const client = getSupabaseClient();
  if (client) {
    await client.from('clinic_emergency_logs').delete().eq('id', id);
  }
  return updated;
}

function readLocalSafety(): SafetyRecord[] {
  if (typeof window === 'undefined') return DEFAULT_SAFETY_RECORDS;
  try {
    const raw = window.localStorage.getItem(SAFETY_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(SAFETY_STORAGE_KEY, JSON.stringify(DEFAULT_SAFETY_RECORDS));
      return DEFAULT_SAFETY_RECORDS;
    }
    return JSON.parse(raw) as SafetyRecord[];
  } catch {
    return DEFAULT_SAFETY_RECORDS;
  }
}

function saveLocalSafety(records: SafetyRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAFETY_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

function readLocalClinic(): ClinicEmergencyEntry[] {
  if (typeof window === 'undefined') return DEFAULT_CLINIC_LOGS;
  try {
    const raw = window.localStorage.getItem(CLINIC_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(CLINIC_STORAGE_KEY, JSON.stringify(DEFAULT_CLINIC_LOGS));
      return DEFAULT_CLINIC_LOGS;
    }
    return JSON.parse(raw) as ClinicEmergencyEntry[];
  } catch {
    return DEFAULT_CLINIC_LOGS;
  }
}

function saveLocalClinic(logs: ClinicEmergencyEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CLINIC_STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // Ignore storage quota errors
  }
}
