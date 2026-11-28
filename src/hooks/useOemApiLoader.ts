import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useDataset } from "@/contexts/DatasetContext";
import { useMachineCatalog } from "@/contexts/MachineCatalogContext";
import { qk } from "@/lib/queryKeys";
import {
  oemIntelligenceApi,
  pickInsights,
  pickKpis,
  type OemApiScope,
  type OemDomainId,
  type OemKpiCard,
  type OemPlainInsights,
} from "@/lib/api/oemIntelligence";
import { extractApiMessage } from "@/lib/api/scope";
import {
  buildOverviewIndexKpis,
  liveSignalsToSeries,
  mergeFleetMachines,
  normalizeComparisonRows,
  type ComparisonRow,
} from "@/lib/oem/apiMappers";
import type { FleetMachine, LiveSeries, OemDomain, OemScope, OemSettings } from "@/lib/oem/types";
import { isOemRoute } from "@/lib/oem/engine";
import { useLocation } from "react-router-dom";

export interface OemDomainIndices {
  pm: number;
  energy: number;
  supply: number;
  ops: number;
}

export interface OemScreenPayload {
  summary: Record<string, unknown> | null;
  plan: Record<string, unknown> | null;
  insights: OemPlainInsights | null;
  kpis: OemKpiCard[];
  comparisonRows: ComparisonRow[];
}

function domainToApi(domain: OemDomain): OemDomainId | null {
  if (domain === "pm") return "pm";
  if (domain === "energy") return "energy";
  if (domain === "supply") return "supply";
  if (domain === "ops") return "ops";
  return null;
}

export function useOemApiLoader(opts: {
  scope: OemScope;
  mid: string;
  domain: OemDomain;
  settings: OemSettings;
}) {
  const { activeRegistryId } = useDataset();
  const { apiParamsFor } = useMachineCatalog();
  const location = useLocation();
  const onOem = isOemRoute(location.pathname);

  const [apiFleet, setApiFleet] = useState<FleetMachine[] | null>(null);
  const [indices, setIndices] = useState<OemDomainIndices | null>(null);
  const [screen, setScreen] = useState<OemScreenPayload>({
    summary: null,
    plan: null,
    insights: null,
    kpis: [],
    comparisonRows: [],
  });
  const [liveByMachine, setLiveByMachine] = useState<Record<string, LiveSeries>>({});
  const [liveUpdatedAt, setLiveUpdatedAt] = useState(() => new Date());
  const [pollMs, setPollMs] = useState(15_000);

  const useApi = Boolean(onOem && activeRegistryId);
  const queryClient = useQueryClient();

  const machineParams = useMemo(() => {
    if (opts.scope !== "machine") return null;
    return apiParamsFor(opts.mid);
  }, [opts.scope, opts.mid, apiParamsFor]);

  useEffect(() => {
    if (!activeRegistryId) return;
    void oemIntelligenceApi
      .meta()
      .then((m) => {
        const sec = m.live_signals_poll_interval_seconds;
        if (sec != null && Number.isFinite(sec) && sec > 0) {
          setPollMs(Math.max(3, sec) * 1000);
        }
      })
      .catch(() => undefined);
  }, [activeRegistryId]);

  const twinId = machineParams?.twin_id ?? "";
  const machineSerial = machineParams?.machine_serial ?? "";

  const apiScope = useMemo((): OemApiScope | null => {
    if (!activeRegistryId) return null;
    if (opts.scope === "machine") {
      if (!machineParams) return null;
      return {
        registry_id: activeRegistryId,
        scope: opts.scope,
        twin_id: machineParams.twin_id,
        machine_serial: machineParams.machine_serial,
      };
    }
    return {
      registry_id: activeRegistryId,
      scope: opts.scope,
    };
  }, [activeRegistryId, opts.scope, machineParams]);

  // ── Fleet query (stable — 5 min stale, doesn't depend on domain) ──────────
  const { data: fleetData, isLoading: fleetLoading, error: fleetErr } = useQuery({
    queryKey: qk.oemFleet(activeRegistryId),
    queryFn: async (): Promise<{ fleet: FleetMachine[]; indices: OemDomainIndices }> => {
      const registryId = activeRegistryId!;
      const [plan, energySum] = await Promise.all([
        oemIntelligenceApi.pmPlan(registryId, undefined, opts.settings),
        oemIntelligenceApi.energySummary({ registry_id: registryId, scope: "fleet" }, opts.settings),
      ]);
      const machines = Array.isArray(plan.machines) ? (plan.machines as Record<string, unknown>[]) : [];
      const profile = Array.isArray(energySum.profile) ? (energySum.profile as Record<string, unknown>[]) : [];
      const fleet = machines.length ? mergeFleetMachines(machines, profile) : [];

      const [pmS, enS, scS, opS] = await Promise.all([
        oemIntelligenceApi.pmSummary({ registry_id: registryId, scope: "fleet" }, opts.settings),
        Promise.resolve(energySum),
        oemIntelligenceApi.supplySummary({ registry_id: registryId, scope: "fleet" }, opts.settings),
        oemIntelligenceApi.opsSummary({ registry_id: registryId, scope: "fleet" }, opts.settings),
      ]);
      const indices: OemDomainIndices = {
        pm: Number(pmS.pm_index ?? 0),
        energy: Number(enS.energy_index ?? 0),
        supply: Number(scS.supply_index ?? 0),
        ops: Number(opS.ops_index ?? 0),
      };
      return { fleet, indices };
    },
    enabled: useApi,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  });

  // Keep local state in sync for callers that use fleet/indices directly
  useEffect(() => {
    if (fleetData) {
      setApiFleet(fleetData.fleet);
      setIndices(fleetData.indices);
    }
  }, [fleetData]);

  // ── Screen query (domain-specific — reloads on scope/mid/domain change) ──
  const { data: screenData, isLoading: screenLoading, error: screenErr } = useQuery({
    queryKey: qk.oemScreen(activeRegistryId, opts.scope, opts.mid, opts.domain),
    queryFn: async (): Promise<OemScreenPayload> => {
      if (!apiScope) return { summary: null, plan: null, insights: null, kpis: [], comparisonRows: [] };

      const snap = fleetData ?? { fleet: [], indices: { pm: 0, energy: 0, supply: 0, ops: 0 } };

      const next: OemScreenPayload = { summary: null, plan: null, insights: null, kpis: [], comparisonRows: [] };

      if (opts.domain === "overview") {
        const scopeFleet = { ...apiScope, scope: "fleet" as const };
        const pmI = await oemIntelligenceApi.pmInsights(scopeFleet, opts.settings);
        next.insights = pickInsights(pmI);
        next.kpis = buildOverviewIndexKpis(snap.indices, snap.fleet, opts.settings);
        return next;
      }

      const apiDomain = domainToApi(opts.domain);
      if (!apiDomain) return next;

      if (apiDomain === "pm") {
        const summary = await oemIntelligenceApi.pmSummary(apiScope, opts.settings);
        next.summary = summary;
        next.kpis = pickKpis(summary);
        if (opts.scope === "fleet") {
          const [plan, insights] = await Promise.all([
            oemIntelligenceApi.pmPlan(apiScope.registry_id ?? null, apiScope.fleet_id, opts.settings),
            oemIntelligenceApi.pmInsights(apiScope, opts.settings),
          ]);
          next.plan = plan;
          next.insights = pickInsights(insights);
        } else {
          const [insights, cmp] = await Promise.all([
            oemIntelligenceApi.pmInsights(apiScope, opts.settings),
            oemIntelligenceApi.pmComparison(apiScope, opts.settings),
          ]);
          next.insights = pickInsights(insights);
          next.comparisonRows = normalizeComparisonRows(cmp);
          const poll = Number(
            (summary.poll_live_signals as { interval_seconds?: number } | undefined)?.interval_seconds ??
              summary.poll_interval_seconds,
          );
          if (Number.isFinite(poll) && poll > 0) setPollMs(Math.max(3, poll) * 1000);
        }
        return next;
      }

      const summaryApi = {
        energy: oemIntelligenceApi.energySummary,
        supply: oemIntelligenceApi.supplySummary,
        ops: oemIntelligenceApi.opsSummary,
      }[apiDomain];
      const insightsApi = {
        energy: oemIntelligenceApi.energyInsights,
        supply: oemIntelligenceApi.supplyInsights,
        ops: oemIntelligenceApi.opsInsights,
      }[apiDomain];
      const cmpApi = {
        energy: oemIntelligenceApi.energyComparison,
        supply: oemIntelligenceApi.supplyComparison,
        ops: oemIntelligenceApi.opsComparison,
      }[apiDomain];

      const summary = await summaryApi(apiScope, opts.settings);
      next.summary = summary;
      next.kpis = pickKpis(summary);
      const insights = await insightsApi(apiScope, opts.settings);
      next.insights = pickInsights(insights);
      if (opts.scope === "machine") {
        const cmp = await cmpApi(apiScope, opts.settings);
        next.comparisonRows = normalizeComparisonRows(cmp);
      }
      return next;
    },
    // Screen depends on fleet being ready (or at least attempted) for overview kpis
    enabled: useApi && (opts.scope !== "machine" || !!machineParams),
    staleTime: 3 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  // Keep local screen state in sync
  useEffect(() => {
    if (screenData) setScreen(screenData);
  }, [screenData]);

  // Merge loading/error from both queries
  const loading = fleetLoading || screenLoading;
  const computedError = useMemo(() => {
    if (opts.scope === "machine" && !machineParams && useApi)
      return "Select a machine from the sidebar (Digital Twin catalog).";
    if (fleetErr) return extractApiMessage(fleetErr, "Failed to load Machine Intelligence");
    if (screenErr) return extractApiMessage(screenErr, "Failed to load Machine Intelligence");
    return null;
  }, [opts.scope, machineParams, useApi, fleetErr, screenErr]);


  const refresh = useCallback(async () => {
    if (!useApi) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: qk.oemFleet(activeRegistryId) }),
      queryClient.invalidateQueries({ queryKey: qk.oemScreen(activeRegistryId, opts.scope, opts.mid, opts.domain) }),
    ]);
  }, [useApi, queryClient, activeRegistryId, opts.scope, opts.mid, opts.domain]);

  const pollLive = useCallback(async () => {
    if (!useApi || opts.scope !== "machine" || !apiScope) return;
    try {
      const data = await oemIntelligenceApi.pmLiveSignals(apiScope, opts.settings);
      const serial = String(data.id ?? opts.mid);
      const series = liveSignalsToSeries(data, serial);
      if (!series) return;
      setLiveByMachine((prev) => ({ ...prev, [serial]: series }));
      setLiveUpdatedAt(new Date());
      const poll = Number(data.poll_interval_seconds);
      if (Number.isFinite(poll) && poll > 0) setPollMs(Math.max(3, poll) * 1000);
    } catch {
      /* poll quietly */
    }
  }, [useApi, opts.scope, apiScope, opts.settings, opts.mid]);

  useEffect(() => {
    if (!useApi || opts.scope !== "machine") return;
    void pollLive();
    const id = window.setInterval(() => void pollLive(), pollMs);
    return () => window.clearInterval(id);
  }, [useApi, opts.scope, pollLive, pollMs]);

  const fleet = useMemo(() => {
    if (!useApi) return [];
    return apiFleet ?? [];
  }, [useApi, apiFleet]);

  return {
    useApi,
    loading,
    error: computedError,
    fleet,
    indices,
    screen,
    refresh,
    live: useApi && opts.scope === "machine" ? liveByMachine : null,
    liveUpdatedAt,
    twinId,
    machineSerial,
    activeRegistryId,
  };
}