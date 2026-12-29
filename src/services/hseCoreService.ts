import type { SupabaseClient } from '@supabase/supabase-js';
import {
  AuditLogEntry,
  SafetyRecordSmart,
  SafetySector,
  SafetySeverity,
  SafetyStatus,
  SectorProfileConfig,
  SectorType,
  StopWorkAuthorityRecord,
} from '../types/hse-core';

export const DEFAULT_WORKSPACE_ID = 'dbafd1ff-630a-4970-b790-10e35c6a90d4';

export const SECTOR_PROFILES: Record<SectorType, SectorProfileConfig> = {
  universal: {
    id: 'universal',
    labelAr: 'شامل لجميع القطاعات',
    labelEn: 'Universal All-Sectors',
    descriptionAr:
      'يجمع بين أساسيات الإخلاء، وجاهزية الإطفاء، والمخاطر الشائعة، والامتثال عبر المواقع.',
    descriptionEn:
      'Combines core evacuation, fire readiness, common hazards, and compliance across sites.',
    focusAreas: [
      'Evacuation Drills',
      'Fire & First-Aid Readiness',
      'Electrical, Hot Work & Height',
      'Toolbox Talks & Induction',
    ],
    recommendedPpe: ['Safety Shoes', 'High-Vis Vest', 'ID Badge'],
    targetEvacuationSeconds: 180,
  },
  office: {
    id: 'office',
    labelAr: 'مكتبي وتجاري',
    labelEn: 'Office & Commercial',
    descriptionAr:
      'يركز على الإخلاء، والإسعافات الأولية، والسلامة الكهربائية المكتبية، وبيئة العمل.',
    descriptionEn:
      'Focuses on evacuation, fire/first aid, office electrical safety, and ergonomics.',
    focusAreas: [
      'Evacuation Drills',
      'Fire & First-Aid Readiness',
      'Office Electrical & Ergonomics',
      'Visitor & Contractor Induction',
    ],
    recommendedPpe: ['Visitor Badge', 'Ergonomic Setup'],
    targetEvacuationSeconds: 180,
  },
  industrial: {
    id: 'industrial',
    labelAr: 'صناعي وتصنيعي',
    labelEn: 'Industrial & Manufacturing',
    descriptionAr:
      'يركز على LOTO، والأعمال الساخنة، وفحص المعدات، والمواد الكيميائية ومناولتها.',
    descriptionEn:
      'Focuses on LOTO, hot work, equipment inspections, SDS chemicals, and handling.',
    focusAreas: [
      'Electrical Safety & LOTO',
      'Hot Work & Fire Watch',
      'Chemical Inventory & SDS',
      'Competency Passport & Handling',
    ],
    recommendedPpe: [
      'Safety Shoes',
      'Hard Hat',
      'Protective Gloves',
      'Eye Protection',
    ],
    targetEvacuationSeconds: 210,
  },
  construction: {
    id: 'construction',
    labelAr: 'إنشائي وبنية تحتية',
    labelEn: 'Construction & Infrastructure',
    descriptionAr:
      'يركز على العمل على الارتفاعات، والسقالات، والحفريات، وتصاريح العمل، والمعدات الثقيلة.',
    descriptionEn:
      'Focuses on working at height, scaffolding, excavations, PTW, and heavy equipment.',
    focusAreas: [
      'Working at Height & LOTO',
      'Hot Work & Daily PTW',
      'Stop Work Authority (SWA)',
      'Contractor Induction',
    ],
    recommendedPpe: [
      'Hard Hat',
      'Steel-Toe Boots',
      'Fall Harness',
      'High-Vis Vest',
    ],
    targetEvacuationSeconds: 240,
  },
  healthcare: {
    id: 'healthcare',
    labelAr: 'صحي ومختبري',
    labelEn: 'Healthcare & Labs',
    descriptionAr:
      'يركز على السلامة الكيميائية والمخبرية، والإخلاء الآمن، وجاهزية الإسعاف، والجولات القيادية.',
    descriptionEn:
      'Focuses on chemical/lab safety, safe evacuation, first-aid readiness, and leadership walks.',
    focusAreas: [
      'Chemical SDS & Spill Control',
      'Evacuation Drills',
      'First-Aid & Emergency Readiness',
      'Leadership Safety Walks',
    ],
    recommendedPpe: ['Protective Gown / Coat', 'Gloves', 'Eye Shield'],
    targetEvacuationSeconds: 180,
  },
};

const storageKey = (workspaceId: string, section: string) =>
  `mysafetypro_core_${workspaceId}_${section}`;

function readList<T>(workspaceId: string, section: string, fallback: T[]): T[] {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(storageKey(workspaceId, section));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeList<T>(workspaceId: string, section: string, data: T[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    storageKey(workspaceId, section),
    JSON.stringify(data)
  );
}

export function getWorkspaceSector(workspaceId: string): SectorType {
  if (typeof window === 'undefined') return 'universal';
  const val = window.localStorage.getItem(
    `mysafetypro_sector_${workspaceId}`
  ) as SectorType | null;
  return val && SECTOR_PROFILES[val] ? val : 'universal';
}

export function setWorkspaceSector(workspaceId: string, sector: SectorType): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(`mysafetypro_sector_${workspaceId}`, sector);
  appendAuditLog({
    workspaceId,
    moduleName: 'Sector Engine',
    action: 'UPDATE_SECTOR_PROFILE',
    actorName: 'HSE System',
    actorRole: 'Safety Officer',
    details: `Sector set to ${sector}`,
  });
}

export function getLtiFreeDays(workspaceId: string): number {
  if (typeof window === 'undefined') return 120;
  const raw = window.localStorage.getItem(`mysafetypro_lti_days_${workspaceId}`);
  const parsed = raw ? Number(raw) : 120;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 120;
}

export function setLtiFreeDays(workspaceId: string, days: number): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    `mysafetypro_lti_days_${workspaceId}`,
    String(Math.max(0, days))
  );
}

export function appendAuditLog(
  entry: Omit<AuditLogEntry, 'id' | 'timestampIso'>
): AuditLogEntry[] {
  const current = readList<AuditLogEntry>(entry.workspaceId, 'audit_trail', []);
  const next: AuditLogEntry[] = [
    {
      ...entry,
      id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestampIso: new Date().toISOString(),
    },
    ...current,
  ].slice(0, 200);
  writeList(entry.workspaceId, 'audit_trail', next);
  return next;
}

export function getAuditLogs(workspaceId: string): AuditLogEntry[] {
  return readList<AuditLogEntry>(workspaceId, 'audit_trail', []);
}

export function getStopWorkRecords(
  workspaceId: string
): StopWorkAuthorityRecord[] {
  return readList<StopWorkAuthorityRecord>(workspaceId, 'swa', []);
}

export function saveStopWorkRecords(
  workspaceId: string,
  items: StopWorkAuthorityRecord[]
): void {
  writeList(workspaceId, 'swa', items);
}

export function hasClosureProof(
  record: Pick<SafetyRecordSmart, 'attachments' | 'metadata'>
): boolean {
  const hasAttachments =
    Array.isArray(record.attachments) && record.attachments.length > 0;
  const closureNote =
    typeof record.metadata?.closure_note === 'string'
      ? record.metadata.closure_note.trim()
      : '';
  return hasAttachments || closureNote.length > 0;
}

export function estimateRiskScore(
  metadata?: SafetyRecordSmart['metadata']
): number {
  const likelihood = Math.min(5, Math.max(1, Number(metadata?.likelihood ?? 3)));
  const impact = Math.min(5, Math.max(1, Number(metadata?.impact ?? 3)));
  return likelihood * impact;
}

export async function listSmartSafetyRecords(
  supabase: SupabaseClient,
  filters?: {
    workspaceId?: string;
    sector?: SafetySector | 'all';
    siteName?: string | 'all';
    status?: SafetyStatus | 'all';
    severity?: SafetySeverity | 'all';
  }
): Promise<SafetyRecordSmart[]> {
  let query = supabase
    .from('safety_records')
    .select('*')
    .eq('workspace_id', filters?.workspaceId ?? DEFAULT_WORKSPACE_ID)
    .order('created_at', { ascending: false });

  if (filters?.sector && filters.sector !== 'all') {
    query = query.eq('sector', filters.sector);
  }
  if (filters?.siteName && filters.siteName !== 'all') {
    query = query.eq('site_name', filters.siteName);
  }
  if (filters?.status && filters.status !== 'all') {
    query = query.eq('status', filters.status);
  }
  if (filters?.severity && filters.severity !== 'all') {
    query = query.eq('severity', filters.severity);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as SafetyRecordSmart[];
}

export async function upsertSmartSafetyRecord(
  supabase: SupabaseClient,
  record: SafetyRecordSmart,
  actor?: { name?: string; role?: string }
): Promise<SafetyRecordSmart> {
  if (record.status === 'مغلق' && !hasClosureProof(record)) {
    throw new Error(
      'يلزم إرفاق مرفق إثبات أو كتابة ملاحظة إغلاق (closure_note) قبل إغلاق السجل.'
    );
  }

  const workspaceId = record.workspace_id || DEFAULT_WORKSPACE_ID;
  const metadata = {
    likelihood: 3,
    impact: 3,
    ...(record.metadata ?? {}),
  };

  const payload: SafetyRecordSmart = {
    ...record,
    workspace_id: workspaceId,
    sector: record.sector || 'universal',
    site_name: record.site_name || 'القسطل',
    record_type: record.record_type || 'hazard',
    risk_score: record.risk_score ?? estimateRiskScore(metadata),
    attachments: Array.isArray(record.attachments) ? record.attachments : [],
    metadata,
  };

  const { data, error } = await supabase
    .from('safety_records')
    .upsert(payload)
    .select()
    .single();

  if (error) throw error;

  appendAuditLog({
    workspaceId,
    moduleName: 'Safety Records',
    action: record.id ? 'UPDATE_SAFETY_RECORD' : 'CREATE_SAFETY_RECORD',
    actorName: actor?.name || 'HSE System',
    actorRole: actor?.role || 'Safety Manager',
    details: `${payload.site_name} | ${payload.sector} | ${payload.status} | score=${payload.risk_score}`,
  });

  return data as SafetyRecordSmart;
}