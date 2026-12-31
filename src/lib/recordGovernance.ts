export interface AuditEntry {
  at: string;
  action: 'create' | 'update';
  actor: string;
  summary: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

const REQUIRED_CANDIDATES = ['title', 'name', 'code', 'panelName', 'vehicleNo', 'permitNo', 'itemName'];

export function validateExtraRecord(
  tabKey: string,
  values: Record<string, unknown>,
  existingRows: Record<string, unknown>[] = [],
  editingId?: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const nonEmptyEntries = Object.entries(values).filter(([, v]) => String(v ?? '').trim() !== '');
  if (nonEmptyEntries.length === 0) {
    errors.push('لا يمكن حفظ سجل فارغ بالكامل.');
  }

  const hasIdentifier = REQUIRED_CANDIDATES.some(
    (k) => String(values[k] ?? '').trim().length > 0
  );
  if (!hasIdentifier && nonEmptyEntries.length < 2) {
    warnings.push('يُفضّل إدخال معرّف واضح أو عنوان للسجل لتسهيل التدقيق.');
  }

  const issueRaw = String(values.issueDate ?? values.startDate ?? values.date ?? '').trim();
  const expiryRaw = String(values.expiryDate ?? values.endDate ?? values.dueDate ?? '').trim();
  if (issueRaw && expiryRaw) {
    const issueTs = Date.parse(issueRaw);
    const expiryTs = Date.parse(expiryRaw);
    if (!Number.isNaN(issueTs) && !Number.isNaN(expiryTs) && expiryTs < issueTs) {
      errors.push('تاريخ الانتهاء أو الاستحقاق لا يمكن أن يسبق تاريخ الإصدار.');
    }
  }

  const duplicateKey = ['permitNo', 'vehicleNo', 'code', 'panelCode'].find(
    (k) => String(values[k] ?? '').trim().length > 0
  );
  if (duplicateKey) {
    const targetVal = String(values[duplicateKey]).trim().toLowerCase();
    const isDuplicate = existingRows.some((row) => {
      const rowId = String(row.id ?? '');
      if (editingId && rowId === editingId) return false;
      return String(row[duplicateKey] ?? '').trim().toLowerCase() === targetVal;
    });
    if (isDuplicate) {
      warnings.push(`تنبيه: يوجد سجل آخر في (${tabKey}) يحمل نفس قيمة ${duplicateKey}.`);
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function attachAuditMetadata(
  values: Record<string, unknown>,
  options: {
    isEdit: boolean;
    actor?: string;
    previousAuditLog?: AuditEntry[];
  }
): Record<string, unknown> {
  const nowIso = new Date().toISOString();
  const actor = (options.actor ?? 'Nabil Mahawreh').trim() || 'Nabil Mahawreh';
  const action: AuditEntry['action'] = options.isEdit ? 'update' : 'create';

  const entry: AuditEntry = {
    at: nowIso,
    action,
    actor,
    summary: options.isEdit ? 'تحديث بيانات السجل' : 'إنشاء سجل جديد',
  };

  const prevLog = Array.isArray(options.previousAuditLog) ? options.previousAuditLog : [];
  const auditLog = [entry, ...prevLog].slice(0, 25);

  return {
    ...values,
    updatedAt: nowIso,
    updatedBy: actor,
    auditAction: action,
    auditLog,
  };
}