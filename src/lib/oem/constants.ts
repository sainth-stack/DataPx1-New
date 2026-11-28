import type { OemDomain } from "./types";

export const OEM_STORAGE_KEY = "px1-oem-intel-v1";

export const OEM_DOMAINS: OemDomain[] = ["overview", "pm", "energy", "supply", "ops"];

export const OEM_DOMAIN_LABEL: Record<OemDomain, string> = {
  overview: "Overview",
  pm: "Predictive Maintenance",
  energy: "Energy Optimization",
  supply: "Supply Chain Optimization",
  ops: "Asset Operations Optimization",
};

export const OEM_NAV_LABEL: Record<OemDomain, string> = {
  overview: "Intelligence Overview",
  pm: "Predictive Maintenance",
  energy: "Energy Optimization",
  supply: "Supply Chain Optimization",
  ops: "Asset Operations",
};

export const OEM_DOMAIN_SIGNALS: Record<OemDomain, string> = {
  overview:
    "Telemetry from Data Ingestion, cleansed by Data Quality Assessment; ERP spares and lead times; MES cycle and downtime events",
  pm: "Vibration, temperature, pressure and motor current; maintenance history; remaining-life models from Data Modelling",
  energy: "Power meters and drive current; machine state (run, idle, off); production counts",
  supply:
    "ERP stock and open purchase orders; supplier lead times; remaining useful life from Predictive Maintenance",
  ops: "Machine states; cycle counts; scrap and rework; downtime reason codes",
};

export const DEFAULT_OEM_SETTINGS = {
  risk: 60,
  oee: 85,
  tariff: 0.18,
  hours: 16,
  days: 250,
  recover: 60,
};

export const FLEET_CSV_COLS = [
  "id",
  "name",
  "risk",
  "rul",
  "mode",
  "window",
  "kw",
  "idle",
  "unit",
  "drift",
  "spare",
  "stock",
  "lead",
  "a",
  "p",
  "q",
  "loss",
] as const;

export const FLEET_CSV_NUMERIC = [
  "risk",
  "rul",
  "kw",
  "idle",
  "drift",
  "stock",
  "lead",
  "a",
  "p",
  "q",
] as const;
