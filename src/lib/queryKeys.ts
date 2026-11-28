/**
 * Canonical React Query key factories.
 * All screens share these keys so the cache is deduped across components.
 */

export const qk = {
  /** All fleets (no filter) — Dashboard, catalog fallback */
  fleets: () => ["fleets"] as const,
  /** Fleet filtered to one registry — MachineCatalog, useAnalyticsScope */
  fleetsByRegistry: (registryId: number | null) => ["fleets", registryId] as const,

  /** GET /api/datasets */
  datasets: (userId: string | null) => ["datasets", userId] as const,
  userSelectedFiles: (userId: string | null) => ["user-selected-files", userId] as const,

  /** Data-processing endpoints */
  dpOverview: (datasetId: string) => ["dp", "overview", datasetId] as const,
  dpStats: (datasetId: string) => ["dp", "stats", datasetId] as const,
  dpFeatures: (datasetId: string) => ["dp", "features", datasetId] as const,
  dpRaw: (datasetId: string, machineId?: string) => ["dp", "raw", datasetId, machineId ?? null] as const,
  dpDistribution: (datasetId: string, feature: string) => ["dp", "dist", datasetId, feature] as const,
  dpFeatureAnalysis: (datasetId: string, target: string) => ["dp", "fa", datasetId, target] as const,

  /** Data-quality endpoints */
  dqRawQuality: (datasetId: string) => ["dq", "raw", datasetId] as const,
  dqEnrichmentStatus: (datasetId: string) => ["dq", "status", datasetId] as const,
  dqSyntheticQuality: (datasetId: string) => ["dq", "synthetic", datasetId] as const,
  dqComparison: (datasetId: string) => ["dq", "comparison", datasetId] as const,

  /** Dashboard */
  fleetDashboard: (fleetId: string | undefined, registryId: number | null, view: string, role?: string) =>
    ["dashboard", "fleet", fleetId, registryId, view, role ?? null] as const,
  machineDashboard: (twinId: string | undefined, registryId: number | null, fleetId: string | undefined, role?: string) =>
    ["dashboard", "machine", twinId, registryId, fleetId, role ?? null] as const,

  /** Analytics / Data Modelling */
  mlFeatures: (registryId: number | null, machineId: string) => ["ml", "features", registryId, machineId] as const,
  kpis: (registryId: number | null, machineId: string, prompt: string) => ["ml", "kpis", registryId, machineId, prompt] as const,

  /** OEM Intelligence */
  oemSettings: (registryId: number | null) => ["oem", "settings", registryId] as const,
  oemFleet: (registryId: number | null) => ["oem", "fleet", registryId] as const,
  oemScreen: (registryId: number | null, scope: string, mid: string, domain: string) =>
    ["oem", "screen", registryId, scope, mid, domain] as const,

  /** Vector AI */
  vectorTab: (tab: string, registryIds: number[]) => ["vector", tab, ...registryIds.slice().sort()] as const,

  /** Reports */
  reportsAgents: (registryId: number | null) => ["reports", "agents", registryId] as const,
  reportsPerf: (registryId: number | null) => ["reports", "perf", registryId] as const,
  reportsSensors: (registryId: number | null) => ["reports", "sensors", registryId] as const,
  reportsCustom: () => ["reports", "custom"] as const,
};
