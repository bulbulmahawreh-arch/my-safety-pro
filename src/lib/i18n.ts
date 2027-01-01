export type SupportedLocale = 'ar' | 'en' | 'fr' | 'hi' | 'la' | 'zh';

export interface LocaleConfig {
  code: SupportedLocale;
  label: string;
  dir: 'rtl' | 'ltr';
}

export const SUPPORTED_LOCALES: LocaleConfig[] = [
  { code: 'ar', label: 'العربية', dir: 'rtl' },
  { code: 'en', label: 'English', dir: 'ltr' },
  { code: 'fr', label: 'Français', dir: 'ltr' },
  { code: 'hi', label: 'हिन्दी', dir: 'ltr' },
  { code: 'la', label: 'Latina', dir: 'ltr' },
  { code: 'zh', label: '中文', dir: 'ltr' },
];

export const DEFAULT_LOCALE: SupportedLocale = 'ar';

export function getLocaleDir(locale: SupportedLocale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export const AI_CHAT_STRINGS: Record<
  SupportedLocale,
  {
    title: string;
    placeholder: string;
    send: string;
    thinking: string;
    disclaimer: string;
    error: string;
  }
> = {
  ar: {
    title: 'مساعد السلامة الذكي',
    placeholder: 'اكتب سؤالك حول التفتيش أو العيادة أو التقارير...',
    send: 'إرسال',
    thinking: 'جارٍ التحليل...',
    disclaimer: 'رد آلي للمساعدة في الصياغة والتحليل ولا يغني عن القرار الميداني أو الطبي.',
    error: 'تعذّر الاتصال بالمساعد حالياً.',
  },
  en: {
    title: 'Smart Safety Assistant',
    placeholder: 'Ask about inspections, clinic FEFO, or reports...',
    send: 'Send',
    thinking: 'Analyzing...',
    disclaimer: 'AI-assisted draft only; does not replace field or medical judgment.',
    error: 'Unable to reach the assistant right now.',
  },
  fr: {
    title: 'Assistant Sécurité IA',
    placeholder: 'Posez une question sur les inspections ou les rapports...',
    send: 'Envoyer',
    thinking: 'Analyse en cours...',
    disclaimer: "Aide à la rédaction uniquement ; ne remplace pas un avis terrain ou médical.",
    error: "Impossible de joindre l'assistant actuellement.",
  },
  hi: {
    title: 'स्मार्ट सुरक्षा सहायक',
    placeholder: 'निरीक्षण, क्लिनिक या रिपोर्ट के बारे में पूछें...',
    send: 'भेजें',
    thinking: 'विश्लेषण जारी है...',
    disclaimer: 'यह केवल मसौदा सहायता है; यह फील्ड या चिकित्सा निर्णय का विकल्प नहीं है।',
    error: 'अभी सहायक से संपर्क नहीं हो पा रहा है।',
  },
  la: {
    title: 'Adiutor Salutis AI',
    placeholder: 'Quaere de inspectionibus, clinica, vel relationibus...',
    send: 'Mitte',
    thinking: 'Analyzans...',
    disclaimer: 'Auxilium tantum ad scribendum; iudicium medicum aut operarium non substituit.',
    error: 'Adiutorem nunc attingere non possumus.',
  },
  zh: {
    title: '智能安全助手',
    placeholder: '询问检查、诊所 FEFO 或报告相关问题...',
    send: '发送',
    thinking: '分析中...',
    disclaimer: '仅供起草与分析参考，不能替代现场或医疗决策。',
    error: '暂时无法连接助手。',
  },
};