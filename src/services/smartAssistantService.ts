import { canSyncWorkspace, toNullableWorkspaceUuid } from './syncContract';
import {
  buildExtraTabStorageKey,
  type ExtraTabDomainKey,
} from './extraTabsStorageService';

export interface SmartDiagnosticIssue {
  id: string;
  domain: ExtraTabDomainKey | 'workspace' | 'runtime';
  severity: 'info' | 'warning' | 'critical';
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
  suggestedActionAr: string;
}

export interface SmartAssistantReport {
  generatedAt: string;
  workspaceId: string;
  syncEligible: boolean;
  storageKeysChecked: string[];
  issues: SmartDiagnosticIssue[];
}

const ALL_DOMAINS: ExtraTabDomainKey[] = [
  'inspections',
  'clinic_fefo',
  'fire_systems',
  'fleet_safety',
  'trainings',
  'permits_ptw',
  'ppe_uniforms',
  'emergency_drills',
];

export function runSmartWorkspaceDiagnostics(
  workspaceId?: string | null
): SmartAssistantReport {
  const normalizedWorkspace = toNullableWorkspaceUuid(workspaceId) ?? 'default';
  const syncEligible = canSyncWorkspace(workspaceId);
  const storageKeysChecked = ALL_DOMAINS.map((domain) =>
    buildExtraTabStorageKey(domain, workspaceId)
  );

  const issues: SmartDiagnosticIssue[] = [];

  if (!syncEligible) {
    issues.push({
      id: 'ws-uuid-check',
      domain: 'workspace',
      severity: 'warning',
      titleAr: 'مساحة العمل غير مؤهلة للمزامنة السحابية بعد',
      titleEn: 'Workspace is not yet eligible for cloud sync',
      detailAr:
        'المعرّف الحالي لا يطابق UUID صالحاً؛ سيبقى الحفظ محلياً عبر localStorage حتى يتم ربط مساحة عمل صالحة.',
      detailEn:
        'Current workspace ID is not a valid UUID; persistence stays local until a valid workspace is attached.',
      suggestedActionAr: 'تحقق من activeWorkspaceId أو أكمل المزامنة المحلية عبر SyncQueueBar.',
    });
  }

  if (typeof window !== 'undefined') {
    for (const domain of ALL_DOMAINS) {
      const key = buildExtraTabStorageKey(domain, workspaceId);
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      try {
        JSON.parse(raw);
      } catch {
        issues.push({
          id: `corrupt-${domain}`,
          domain,
          severity: 'critical',
          titleAr: `تلف محتوى التخزين المحلي في ${domain}`,
          titleEn: `Corrupted localStorage payload in ${domain}`,
          detailAr: 'تعذر تحليل JSON المخزن لهذا التبويب وقد يسبب تعطل التحميل.',
          detailEn: 'Failed to parse stored JSON for this tab.',
          suggestedActionAr: 'إعادة تهيئة مفتاح التبويب أو أخذ نسخة احتياطية قبل المسح.',
        });
      }
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    workspaceId: normalizedWorkspace,
    syncEligible,
    storageKeysChecked,
    issues,
  };
}

export function repairCorruptedExtraTabKeys(
  workspaceId?: string | null
): { repairedKeys: string[] } {
  const repairedKeys: string[] = [];
  if (typeof window === 'undefined') return { repairedKeys };

  for (const domain of ALL_DOMAINS) {
    const key = buildExtraTabStorageKey(domain, workspaceId);
    const raw = window.localStorage.getItem(key);
    if (!raw) continue;
    try {
      JSON.parse(raw);
    } catch {
      window.localStorage.removeItem(key);
      repairedKeys.push(key);
    }
  }

  return { repairedKeys };
}