import { DEFAULT_OEM_SETTINGS } from "@/lib/oem/constants";
import type { OemSettings } from "@/lib/oem/types";

export type OemSettingSource = "registry_override" | "existing_resolver" | "not_configured";

export interface OemRegistrySettingsPayload {
  registry_id: number;
  settings: Partial<Record<keyof OemSettings, number | null>>;
  sources: Partial<Record<keyof OemSettings, OemSettingSource>>;
  overrides: Partial<Record<keyof OemSettings, number>>;
}

function num(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = parseFloat(value);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

/** Merge API effective settings with defaults for UI and chart thresholds. */
export function effectiveOemSettings(payload: OemRegistrySettingsPayload | null | undefined): OemSettings {
  const s = payload?.settings ?? {};
  return {
    risk: num(s.risk, DEFAULT_OEM_SETTINGS.risk),
    oee: num(s.oee, DEFAULT_OEM_SETTINGS.oee),
    tariff: num(s.tariff, DEFAULT_OEM_SETTINGS.tariff),
    hours: num(s.hours, DEFAULT_OEM_SETTINGS.hours),
    days: num(s.days, DEFAULT_OEM_SETTINGS.days),
    recover: num(s.recover, DEFAULT_OEM_SETTINGS.recover),
  };
}