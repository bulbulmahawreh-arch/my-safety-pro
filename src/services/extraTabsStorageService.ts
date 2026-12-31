import { canSyncWorkspace, toNullableWorkspaceUuid } from './syncContract';

export type ExtraTabDomainKey =
  | 'inspections'
  | 'clinic_fefo'
  | 'fire_systems'
  | 'fleet_safety'
  | 'trainings'
  | 'permits_ptw'
  | 'ppe_uniforms'
  | 'emergency_drills';

const STORAGE_PREFIX = 'msp_extra_tab_v1';

export function buildExtraTabStorageKey(
  domain: ExtraTabDomainKey,
  workspaceId?: string | null
): string {
  const scope = toNullableWorkspaceUuid(workspaceId) ?? 'default';
  return `${STORAGE_PREFIX}:${domain}:${scope}`;
}

export function loadExtraTabState<T>(
  domain: ExtraTabDomainKey,
  fallback: T,
  workspaceId?: string | null
): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(buildExtraTabStorageKey(domain, workspaceId));
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveExtraTabState<T>(
  domain: ExtraTabDomainKey,
  value: T,
  workspaceId?: string | null
): { persistedLocally: boolean; syncEligible: boolean } {
  let persistedLocally = false;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        buildExtraTabStorageKey(domain, workspaceId),
        JSON.stringify(value)
      );
      persistedLocally = true;
    } catch {
      persistedLocally = false;
    }
  }
  return {
    persistedLocally,
    syncEligible: canSyncWorkspace(workspaceId),
  };
}