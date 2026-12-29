export type SectorType =
  | 'universal'
  | 'office'
  | 'industrial'
  | 'construction'
  | 'healthcare';

export type SafetySector =
  | SectorType
  | 'warehouses'
  | 'manufacturing'
  | 'logistics'
  | 'fire_energy'
  | 'clinic';

export type SafetyRecordType =
  | 'hazard'
  | 'incident'
  | 'near_miss'
  | 'inspection'
  | 'ptw'
  | 'environmental';

export type SafetySeverity = 'عالي' | 'متوسط' | 'منخفض';
export type SafetyStatus = 'مفتوح' | 'قيد المعالجة' | 'مغلق';

export interface SectorProfileConfig {
  id: SectorType;
  labelAr: string;
  labelEn: string;
  descriptionAr: string;
  descriptionEn: string;
  focusAreas: string[];
  recommendedPpe: string[];
  targetEvacuationSeconds: number;
}

export interface StopWorkAuthorityRecord {
  id: string;
  workspaceId: string;
  locationOrZone: string;
  hazardSummary: string;
  issuedBy: string;
  issuedAt: string;
  status: 'active' | 'resolved';
  rootCauseClosed: boolean;
  approvedBySafetyManager?: string;
  resolvedAt?: string;
}

export interface AuditLogEntry {
  id: string;
  workspaceId: string;
  moduleName: string;
  action: string;
  actorName: string;
  actorRole: string;
  timestampIso: string;
  details?: string;
}

export interface SafetyAttachment {
  name?: string;
  url: string;
  type?: string;
}

export interface SafetyRecordMetadata {
  likelihood?: number; // 1..5
  impact?: number; // 1..5
  closure_note?: string | null;
  checklist?: Array<{ id: string; label: string; done: boolean }>;
  [key: string]: unknown;
}

export interface SafetyRecordSmart {
  id?: string;
  workspace_id: string;
  reference_code?: string | null;
  zone_name: string;
  title: string;
  severity: SafetySeverity;
  status: SafetyStatus;
  corrective_action?: string | null;
  sector: SafetySector;
  site_name: string;
  record_type: SafetyRecordType;
  risk_score?: number | null;
  due_date?: string | null;
  assigned_to?: string | null;
  closed_at?: string | null;
  attachments: SafetyAttachment[];
  metadata: SafetyRecordMetadata;
}