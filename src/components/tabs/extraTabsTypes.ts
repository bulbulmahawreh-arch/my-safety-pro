export type ExtraTabId =
  | "inspections"
  | "clinic_fefo"
  | "fire_systems"
  | "fleet_safety"
  | "trainings";

export interface InspectionEntry {
  id: string;
  assetName: string;
  inspectionType: string;
  zone: string;
  status: "Pass" | "Action Required" | "Overdue";
  extraNotes?: string;
  inspectedAt: string;
}

export interface ClinicFefoItem {
  id: string;
  itemName: string;
  batchCode: string;
  expiryDate: string;
  quantity: number;
  lastDispensedTo?: string;
}

export interface FirePanelEntry {
  id: string;
  panelName: string;
  loopOrZone: string;
  status: "Normal" | "Fault" | "Maintenance";
  nextServiceDate: string;
}

export interface FleetEntry {
  id: string;
  plateOrCode: string;
  vehicleModel: string;
  registrationExpiry: string;
  ready: boolean;
}

export interface TrainingEntry {
  id: string;
  courseTitle: string;
  attendeesCount: number;
  completedDate: string;
  renewalDate: string;
}
