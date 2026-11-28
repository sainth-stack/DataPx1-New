export type OemDomain = "overview" | "pm" | "energy" | "supply" | "ops";
export type OemScope = "fleet" | "machine";

export const EMPTY_FLEET_MACHINE: FleetMachine = {
  id: "—",
  name: "No machine selected",
  risk: 0,
  rul: 0,
  mode: "—",
  window: "—",
  kw: 0,
  idle: 0,
  unit: "—",
  drift: 0,
  spare: "—",
  stock: 0,
  lead: 0,
  a: 0,
  p: 0,
  q: 0,
  loss: "—",
};

export interface FleetMachine {
  id: string;
  /** Digital Twin id when loaded from API */
  twinId?: string;
  machineSerial?: string;
  name: string;
  risk: number;
  rul: number;
  mode: string;
  window: string;
  kw: number;
  idle: number;
  unit: string;
  drift: number;
  spare: string;
  stock: number;
  lead: number;
  a: number;
  p: number;
  q: number;
  loss: string;
}

export interface OemSettings {
  risk: number;
  oee: number;
  tariff: number;
  hours: number;
  days: number;
  recover: number;
}

export type OemActionType =
  | "service"
  | "expedite"
  | "po"
  | "standby"
  | "trigger"
  | "report";

export interface OemAction {
  id: string;
  type: OemActionType;
  mid: string;
  text: string;
  domain: OemDomain;
  domainLabel: string;
  at: number;
  status: "Queued" | "Done";
}

export type Tone = "crit" | "warn" | "ok" | "plain";

export interface LiveSeries {
  vib: number[];
  temp: number[];
  kw: number[];
}
