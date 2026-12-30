export type AppLocale = 'ar' | 'en';
export type RecordStatus = 'Open' | 'In Progress' | 'Closed';
export type SeverityLevel = 'Low' | 'Medium' | 'High';

export interface BilingualOption<T extends string = string> {
  value: T;
  ar: string;
  en: string;
}

export const SECTOR_OPTIONS = [
  { value: 'general', ar: 'عام', en: 'General' },
  { value: 'industrial', ar: 'صناعي', en: 'Industrial' },
  { value: 'construction', ar: 'إنشاءات', en: 'Construction' },
  { value: 'office', ar: 'مكتبي وإداري', en: 'Office & Admin' },
  { value: 'agriculture', ar: 'زراعي وبيئي', en: 'Agriculture & Environment' },
] as const satisfies readonly BilingualOption[];

export const SITE_ZONE_OPTIONS = [
  { value: 'universal', ar: 'شامل', en: 'Universal' },
  { value: 'warehouses', ar: 'المستودعات', en: 'Warehouses' },
  { value: 'manufacturing', ar: 'التصنيع', en: 'Manufacturing' },
  { value: 'logistics', ar: 'اللوجستيات', en: 'Logistics' },
  { value: 'fire_energy', ar: 'الإطفاء والطاقة', en: 'Fire & Energy' },
] as const satisfies readonly BilingualOption[];

export const STATUS_OPTIONS = [
  { value: 'Open', ar: 'مفتوح', en: 'Open' },
  { value: 'In Progress', ar: 'قيد المعالجة', en: 'In Progress' },
  { value: 'Closed', ar: 'مغلق', en: 'Closed' },
] as const satisfies readonly BilingualOption<RecordStatus>[];

export const SEVERITY_OPTIONS = [
  { value: 'Low', ar: 'منخفض', en: 'Low' },
  { value: 'Medium', ar: 'متوسط', en: 'Medium' },
  { value: 'High', ar: 'عالي', en: 'High' },
] as const satisfies readonly BilingualOption<SeverityLevel>[];

export const TABS_COMMON_LABELS = {
  severity: { ar: 'الخطورة', en: 'Severity' },
  status: { ar: 'الحالة', en: 'Status' },
  dueDate: { ar: 'تاريخ الاستحقاق', en: 'Due Date' },
  actions: { ar: 'الإجراءات', en: 'Actions' },
  loading: { ar: 'جاري التحميل...', en: 'Loading records...' },
  noMatches: { ar: 'لا توجد سجلات مطابقة.', en: 'No matching records.' },
  delete: { ar: 'حذف', en: 'Delete' },
  cancel: { ar: 'إلغاء', en: 'Cancel' },
  confirmClose: { ar: 'تأكيد الإغلاق', en: 'Confirm Close' },
  closureProofTitle: { ar: 'إثبات الإغلاق مطلوب', en: 'Closure Proof Required' },
  closureNotePlaceholder: {
    ar: 'ملاحظة الإغلاق / الإجراء المنفّذ...',
    en: 'Closure note...',
  },
  evidenceUrlPlaceholder: {
    ar: 'رابط الدليل أو المرفق (اختياري)',
    en: 'Evidence URL (optional)',
  },
} as const;

export function pickLocale(locale: AppLocale, entry: { ar: string; en: string }): string;
export function pickLocale(locale: AppLocale, ar: string, en: string): string;
export function pickLocale(
  locale: AppLocale,
  entryOrAr: { ar: string; en: string } | string,
  en?: string
): string {
  if (typeof entryOrAr === 'string') {
    return locale === 'ar' ? entryOrAr : (en ?? entryOrAr);
  }
  return locale === 'ar' ? entryOrAr.ar : entryOrAr.en;
}

export function getOptionLabel<T extends string>(
  options: readonly BilingualOption<T>[],
  value: string,
  locale: AppLocale
): string {
  const found = options.find((item) => item.value === value);
  return found ? pickLocale(locale, found) : value;
}
