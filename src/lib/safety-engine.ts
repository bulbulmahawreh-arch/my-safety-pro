export type {
  SeverityLevel,
  RecordStatus,
  ClinicCaseType,
  ClinicStatus,
  SafetyRecord,
  ClinicEmergencyEntry,
  PiSessionInfo,
} from '../types/safety';

export interface RiskMatrixScore {
  likelihood: number;
  consequence: number;
  score: number;
  rating: 'Low' | 'Medium' | 'High' | 'Critical';
}

export function calculateRiskScore(likelihood: number, consequence: number): RiskMatrixScore {
  const safeL = Math.min(5, Math.max(1, Math.round(likelihood)));
  const safeC = Math.min(5, Math.max(1, Math.round(consequence)));
  const score = safeL * safeC;

  let rating: RiskMatrixScore['rating'] = 'Low';
  if (score >= 15) {
    rating = 'Critical';
  } else if (score >= 10) {
    rating = 'High';
  } else if (score >= 5) {
    rating = 'Medium';
  }

  return { likelihood: safeL, consequence: safeC, score, rating };
}

export function sanitizeText(input: string): string {
  return input.replace(/[<>]/g, '').trim();
}

export function generateReferenceCode(prefix: 'SAF' | 'CLN'): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${y}${m}${d}-${rand}`;
}
