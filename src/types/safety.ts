export type SeverityLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type RecordStatus = 'Open' | 'In Progress' | 'Closed';
export type ClinicCaseType = 'First Aid' | 'Emergency Drill' | 'Medical Check' | 'Supply Stock';
export type ClinicStatus = 'Resolved' | 'Follow-up' | 'Escalated';

export interface SafetyRecord {
  id: string;
  createdAt: string;
  referenceCode: string;
  zoneName: string;
  hazardTitle: string;
  severity: SeverityLevel;
  status: RecordStatus;
  correctiveAction: string;
  piAuthRef?: string;
}

export interface ClinicEmergencyEntry {
  id: string;
  createdAt: string;
  caseCode: string;
  incidentType: ClinicCaseType;
  locationZone: string;
  summary: string;
  firstAidGiven: string;
  status: ClinicStatus;
  piAuthRef?: string;
}

export interface PiSessionInfo {
  connected: boolean;
  username?: string;
  uid?: string;
}
