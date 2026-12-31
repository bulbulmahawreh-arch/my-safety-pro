export type ExtraPhaseTwoTabId =
  | "permits_ptw"
  | "ppe_uniforms"
  | "emergency_drills";

export interface PermitToWorkEntry {
  id: string;
  permitType: "Hot Work" | "Confined Space" | "LOTO" | "General";
  zone: string;
  contractorOrTeam: string;
  status: "Pending" | "Approved" | "Expired" | "Closed";
  expiresAt: string;
}

export interface PpeUniformEntry {
  id: string;
  employeeOrDept: string;
  itemName: string;
  sizeOrSpec: string;
  issuedAt: string;
  nextReplacementAt: string;
}

export interface EmergencyDrillEntry {
  id: string;
  siteName: string;
  drillType: "Evacuation" | "Fire Alarm" | "Spill";
  assemblyPoint: string;
  drillDate: string;
  durationMinutes: number;
}
