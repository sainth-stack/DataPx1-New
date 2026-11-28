import { apiClient } from "./client";
import type { OemRegistrySettingsPayload } from "@/lib/oem/settings";
import type { OemScope, OemSettings } from "@/lib/oem/types";

export interface OemApiScope {
  registry_id?: number | null;
  fleet_id?: string | null;
  scope: OemScope;
  twin_id?: string;
  machine_serial?: string;
}

export interface OemKpiCard {
  label: string;
  value: string;
  subtitle: string;
  tone: string;
  small?: boolean;
}

export interface OemPlainInsights {
  see: string[];
  issues: string[];
  actions: string[];
  source?: string;
}

type OemEnvelope<T> = {
  status?: boolean;
  success?: boolean;
  message?: string;
  data?: T;
};

export function assertOemStatus<T>(payload: OemEnvelope<T>, fallback = "Request failed"): T {
  const ok = payload.status === true || payload.success === true;
  if (!ok) {
    throw new Error(payload.message || fallback);
  }
  if (payload.data === undefined) {
    throw new Error(fallback);
  }
  return payload.data;
}

function settingsParams(settings: OemSettings): Record<string, number> {
  return {
    risk: settings.risk,
    oee: settings.oee,
    tariff: settings.tariff,
    hours: settings.hours,
    days: settings.days,
    recover: settings.recover,
  };
}

function baseParams(scope: OemApiScope, settings?: OemSettings): Record<string, unknown> {
  const params: Record<string, unknown> = { scope: scope.scope };
  if (scope.registry_id != null) params.registry_id = scope.registry_id;
  if (scope.fleet_id) params.fleet_id = scope.fleet_id;
  if (scope.scope === "machine") {
    if (scope.twin_id) params.twin_id = scope.twin_id;
    if (scope.machine_serial) params.machine_serial = scope.machine_serial;
  }
  if (settings) Object.assign(params, settingsParams(settings));
  return params;
}

async function put<T>(path: string, body: unknown, params: Record<string, unknown>): Promise<T> {
  const { data } = await apiClient.put<OemEnvelope<T>>(path, body, { params, timeout: 30_000 });
  return assertOemStatus(data);
}

async function get<T>(path: string, params: Record<string, unknown>): Promise<T> {
  const { data } = await apiClient.get<OemEnvelope<T>>(path, { params, timeout: 120_000 });
  return assertOemStatus(data);
}

export type OemDomainId = "pm" | "energy" | "supply" | "ops";

export const oemIntelligenceApi = {
  meta() {
    return get<{
      domains: { id: string; apis: { id: string; path: string; poll?: boolean }[] }[];
      live_signals_poll_interval_seconds?: number | null;
    }>("/api/oem-intelligence/meta", {});
  },

  getRegistrySettings(registryId: number) {
    return get<OemRegistrySettingsPayload>("/api/oem-intelligence/settings", {
      registry_id: registryId,
    });
  },

  updateRegistrySettings(registryId: number, payload: Partial<OemSettings>) {
    return put<OemRegistrySettingsPayload>("/api/oem-intelligence/settings", payload, {
      registry_id: registryId,
    });
  },

  pmSummary(scope: OemApiScope, settings?: OemSettings) {
    return get<Record<string, unknown>>(
      "/api/oem-intelligence/predictive-maintenance/summary",
      baseParams(scope, settings),
    );
  },
  pmPlan(registry_id: number | null, fleet_id: string | null | undefined, settings?: OemSettings) {
    const params: Record<string, unknown> = {};
    if (registry_id != null) params.registry_id = registry_id;
    if (fleet_id) params.fleet_id = fleet_id;
    if (settings) Object.assign(params, settingsParams(settings));
    return get<Record<string, unknown>>(
      "/api/oem-intelligence/predictive-maintenance/plan",
      params,
    );
  },
  pmInsights(scope: OemApiScope, settings?: OemSettings) {
    return get<Record<string, unknown>>(
      "/api/oem-intelligence/predictive-maintenance/insights",
      baseParams(scope, settings),
    );
  },
  pmComparison(scope: OemApiScope, settings?: OemSettings) {
    return get<Record<string, unknown>>(
      "/api/oem-intelligence/predictive-maintenance/comparison",
      baseParams(scope, settings),
    );
  },
  pmLiveSignals(scope: OemApiScope, settings?: OemSettings, points = 40) {
    return get<Record<string, unknown>>(
      "/api/oem-intelligence/predictive-maintenance/live-signals",
      { ...baseParams(scope, settings), points },
    );
  },

  energySummary(scope: OemApiScope, settings?: OemSettings) {
    return get<Record<string, unknown>>("/api/oem-intelligence/energy/summary", baseParams(scope, settings));
  },
  energyInsights(scope: OemApiScope, settings?: OemSettings) {
    return get<Record<string, unknown>>("/api/oem-intelligence/energy/insights", baseParams(scope, settings));
  },
  energyComparison(scope: OemApiScope, settings?: OemSettings) {
    return get<Record<string, unknown>>("/api/oem-intelligence/energy/comparison", baseParams(scope, settings));
  },

  supplySummary(scope: OemApiScope, settings?: OemSettings) {
    return get<Record<string, unknown>>(
      "/api/oem-intelligence/supply-chain/summary",
      baseParams(scope, settings),
    );
  },
  supplyInsights(scope: OemApiScope, settings?: OemSettings) {
    return get<Record<string, unknown>>(
      "/api/oem-intelligence/supply-chain/insights",
      baseParams(scope, settings),
    );
  },
  supplyComparison(scope: OemApiScope, settings?: OemSettings) {
    return get<Record<string, unknown>>(
      "/api/oem-intelligence/supply-chain/comparison",
      baseParams(scope, settings),
    );
  },

  opsSummary(scope: OemApiScope, settings?: OemSettings) {
    return get<Record<string, unknown>>(
      "/api/oem-intelligence/asset-operations/summary",
      baseParams(scope, settings),
    );
  },
  opsInsights(scope: OemApiScope, settings?: OemSettings) {
    return get<Record<string, unknown>>(
      "/api/oem-intelligence/asset-operations/insights",
      baseParams(scope, settings),
    );
  },
  opsComparison(scope: OemApiScope, settings?: OemSettings) {
    return get<Record<string, unknown>>(
      "/api/oem-intelligence/asset-operations/comparison",
      baseParams(scope, settings),
    );
  },
};

export function pickInsights(data: Record<string, unknown> | null | undefined): OemPlainInsights | null {
  const raw = data?.insights;
  if (!raw || typeof raw !== "object") return null;
  const ins = raw as Record<string, unknown>;
  return {
    see: Array.isArray(ins.see) ? (ins.see as string[]) : [],
    issues: Array.isArray(ins.issues) ? (ins.issues as string[]) : [],
    actions: Array.isArray(ins.actions) ? (ins.actions as string[]) : [],
    source: typeof ins.source === "string" ? ins.source : undefined,
  };
}

export function pickKpis(data: Record<string, unknown> | null | undefined): OemKpiCard[] {
  const kpis = data?.kpis;
  if (!Array.isArray(kpis)) return [];
  return kpis
    .filter((k) => k && typeof k === "object")
    .map((k) => {
      const row = k as Record<string, unknown>;
      return {
        label: String(row.label ?? ""),
        value: String(row.value ?? "—"),
        subtitle: String(row.subtitle ?? ""),
        tone: String(row.tone ?? "plain"),
        small: Boolean(row.small),
      };
    });
}