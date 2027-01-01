import type { SupportedLocale } from "@/lib/i18n/config";
export type AppLocale = SupportedLocale;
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
  severity: {
    ar: 'الخطورة',
    en: 'Severity',
    fr: 'Gravité',
    hi: 'गंभीरता',
    la: 'Gravitas',
    zh: '严重程度',
  },
  status: {
    ar: 'الحالة',
    en: 'Status',
    fr: 'Statut',
    hi: 'स्थिति',
    la: 'Status',
    zh: '状态',
  },
  dueDate: {
    ar: 'تاريخ الاستحقاق',
    en: 'Due Date',
    fr: 'Échéance',
    hi: 'नियत तिथि',
    la: 'Dies debitus',
    zh: '截止日期',
  },
  actions: {
    ar: 'الإجراءات',
    en: 'Actions',
    fr: 'Actions',
    hi: 'कार्रवाइयाँ',
    la: 'Actiones',
    zh: '操作',
  },
  loading: {
    ar: 'جاري تحميل السجلات...',
    en: 'Loading records...',
    fr: 'Chargement des enregistrements...',
    hi: 'रिकॉर्ड लोड हो रहे हैं...',
    la: 'Acta onerantur...',
    zh: '正在加载记录...',
  },
  noMatches: {
    ar: 'لا توجد سجلات مطابقة.',
    en: 'No matching records.',
    fr: 'Aucun enregistrement correspondant.',
    hi: 'कोई मेल खाता रिकॉर्ड नहीं मिला।',
    la: 'Nulla acta congruentia.',
    zh: '没有匹配的记录。',
  },
  delete: {
    ar: 'حذف',
    en: 'Delete',
    fr: 'Supprimer',
    hi: 'हटाएँ',
    la: 'Delere',
    zh: '删除',
  },
  cancel: {
    ar: 'إلغاء',
    en: 'Cancel',
    fr: 'Annuler',
    hi: 'रद्द करें',
    la: 'Cancelare',
    zh: '取消',
  },
  confirmClose: {
    ar: 'تأكيد الإغلاق',
    en: 'Confirm Close',
    fr: 'Confirmer la fermeture',
    hi: 'बंद करने की पुष्टि करें',
    la: 'Clausuram confirma',
    zh: '确认关闭',
  },
  closureProofTitle: {
    ar: 'إثبات الإغلاق مطلوب',
    en: 'Closure Proof Required',
    fr: 'Preuve de clôture requise',
    hi: 'बंद करने का प्रमाण आवश्यक',
    la: 'Probatio clausurae requiritur',
    zh: '需要关闭凭证',
  },
  closureNotePlaceholder: {
    ar: 'ملاحظة الإغلاق...',
    en: 'Closure note...',
    fr: 'Note de clôture...',
    hi: 'बंद करने का नोट...',
    la: 'Nota clausurae...',
    zh: '关闭备注...',
  },
  evidenceUrlPlaceholder: {
    ar: 'رابط الدليل (اختياري)',
    en: 'Evidence URL (optional)',
    fr: 'URL de preuve (facultatif)',
    hi: 'प्रमाण URL (वैकल्पिक)',
    la: 'URL probationis (optionalis)',
    zh: '证据链接（可选）',
  },} as const;

type LocaleEntry = Partial<Record<AppLocale, string>> & { ar: string; en: string };
export function pickLocale(locale: AppLocale, entry: LocaleEntry): string;
export function pickLocale(locale: AppLocale, ar: string, en: string): string;
export function pickLocale(
  locale: AppLocale,
  entryOrAr: LocaleEntry | string,
  en?: string
): string {
  if (typeof entryOrAr === 'string') {
    if (locale === 'ar') return entryOrAr;
    return en ?? entryOrAr;
  }
  return entryOrAr[locale] ?? (locale === 'ar' ? entryOrAr.ar : entryOrAr.en) ?? entryOrAr.ar;
}

export function getOptionLabel<T extends string>(
  options: readonly BilingualOption<T>[],
  value: string,
  locale: AppLocale
): string {
  const found = options.find((item) => item.value === value);
  return found ? pickLocale(locale, found) : value;
}
