export interface ExtraSafetyFields {
  inspectionType?: string;
  extraNotes?: string;
}

export function mergeSafetyMetadata(
  baseMetadata: Record<string, unknown> | undefined,
  extra: ExtraSafetyFields
): Record<string, unknown> {
  return {
    ...(baseMetadata ?? {}),
    ...(extra.inspectionType ? { inspection_type: extra.inspectionType } : {}),
    ...(extra.extraNotes ? { extra_notes: extra.extraNotes } : {}),
  };
}
