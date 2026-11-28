import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  DEFAULT_OEM_SETTINGS,
  OEM_DOMAIN_LABEL,
  OEM_STORAGE_KEY,
} from "@/lib/oem/constants";
import {
  aggregateFleet,
  parseDomainFromPath,
  oemPathForDomain,
} from "@/lib/oem/engine";
import {
  EMPTY_FLEET_MACHINE as EMPTY_MACHINE,
  type FleetMachine,
  type LiveSeries,
  type OemAction,
  type OemActionType,
  type OemDomain,
  type OemScope,
  type OemSettings,
} from "@/lib/oem/types";
import { useLocation, useNavigate } from "react-router-dom";
import { useOemApiLoader, type OemDomainIndices, type OemScreenPayload } from "@/hooks/useOemApiLoader";
import { useMachineCatalog } from "@/contexts/MachineCatalogContext";
import { oemIntelligenceApi, type OemKpiCard, type OemPlainInsights } from "@/lib/api/oemIntelligence";
import { apiTone } from "@/lib/oem/apiMappers";
import type { ComparisonRow } from "@/lib/oem/apiMappers";
import { pickDefaultMachineId } from "@/lib/machineCatalog";
import { useDataset } from "@/contexts/DatasetContext";
import { effectiveOemSettings, type OemSettingSource, type OemRegistrySettingsPayload } from "@/lib/oem/settings";
import { qk } from "@/lib/queryKeys";
import { extractApiMessage } from "@/lib/api/scope";

interface PersistedState {
  scope?: OemScope;
  domain?: OemDomain;
  mid?: string;
  actions?: OemAction[];
}

interface OemIntelligenceContextValue {
  scope: OemScope;
  domain: OemDomain;
  mid: string;
  settings: OemSettings;
  actions: OemAction[];
  fleet: FleetMachine[];
  machine: FleetMachine;
  agg: ReturnType<typeof aggregateFleet>;
  live: Record<string, LiveSeries>;
  liveUpdatedAt: Date;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  setScope: (scope: OemScope) => void;
  setDomain: (domain: OemDomain) => void;
  setMid: (id: string) => void;
  pickMachine: (mid: string) => void;
  saveSettings: (settings: OemSettings) => Promise<void>;
  settingsLoading: boolean;
  settingsSaving: boolean;
  settingSources: Partial<Record<keyof OemSettings, OemSettingSource>>;
  addAction: (type: OemActionType, mid: string, text: string) => void;
  markActionDone: (id: string) => void;
  isQueued: (type: OemActionType, mid: string) => boolean;
  apiMode: boolean;
  apiLoading: boolean;
  apiError: string | null;
  screen: OemScreenPayload;
  domainIndices: OemDomainIndices | null;
  domainKpis: OemKpiCard[];
  domainInsights: OemPlainInsights | null;
  comparisonRows: ComparisonRow[];
  refreshApi: () => void;
  activeRegistryId: number | null;
}

const OemIntelligenceContext = createContext<OemIntelligenceContextValue | null>(null);

function loadPersisted(): PersistedState {
  try {
    const raw = localStorage.getItem(OEM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as PersistedState & { fleet?: unknown };
    delete parsed.fleet;
    return parsed;
  } catch {
    return {};
  }
}

function resolveMachineId(
  catalog: { displayId: string }[],
  fleet: FleetMachine[],
  preferred?: string,
): string {
  const fromCatalog = pickDefaultMachineId(catalog, preferred);
  if (fromCatalog) return fromCatalog;
  if (preferred && fleet.some((m) => m.id === preferred)) return preferred;
  return fleet[0]?.id ?? preferred ?? "";
}

export function OemIntelligenceProvider({ children }: { children: ReactNode }) {
  const saved = loadPersisted();
  const location = useLocation();
  const navigate = useNavigate();

  const [scope, setScopeState] = useState<OemScope>(saved.scope ?? "fleet");
  const [mid, setMidState] = useState(saved.mid ?? "");
  const [settings, setSettings] = useState<OemSettings>(DEFAULT_OEM_SETTINGS);
  const [settingSources, setSettingSources] = useState<
    Partial<Record<keyof OemSettings, OemSettingSource>>
  >({});
  const [actions, setActions] = useState<OemAction[]>(saved.actions ?? []);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const domainFromRoute = parseDomainFromPath(location.pathname) ?? "overview";
  const domain = domainFromRoute;

  const { activeRegistryId } = useDataset();
  const queryClient = useQueryClient();
  const { catalog, findMachine, registryId } = useMachineCatalog();

  const registryKey = activeRegistryId ?? registryId;

  const { data: registrySettingsPayload, isLoading: settingsLoading } = useQuery({
    queryKey: qk.oemSettings(registryKey),
    queryFn: () => oemIntelligenceApi.getRegistrySettings(registryKey!),
    enabled: registryKey != null,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  useEffect(() => {
    if (!registrySettingsPayload) return;
    setSettings(effectiveOemSettings(registrySettingsPayload));
    setSettingSources(registrySettingsPayload.sources ?? {});
  }, [registrySettingsPayload]);

  const saveSettingsMutation = useMutation({
    mutationFn: async (payload: OemSettings) => {
      if (registryKey == null) {
        throw new Error("Select a dataset before saving intelligence settings.");
      }
      return oemIntelligenceApi.updateRegistrySettings(registryKey, payload);
    },
    onSuccess: (data: OemRegistrySettingsPayload) => {
      setSettings(effectiveOemSettings(data));
      setSettingSources(data.sources ?? {});
      queryClient.setQueryData(qk.oemSettings(registryKey), data);
      void queryClient.invalidateQueries({
        predicate: (q) =>
          Array.isArray(q.queryKey) &&
          q.queryKey[0] === "oem" &&
          q.queryKey[2] === registryKey &&
          (q.queryKey[1] === "fleet" || q.queryKey[1] === "screen"),
      });
      toast.success("Settings saved for this registry");
    },
    onError: (err) => {
      toast.error(extractApiMessage(err, "Could not save intelligence settings"));
    },
  });

  const api = useOemApiLoader({
    scope,
    mid,
    domain,
    settings,
  });

  const fleet = api.fleet;
  const apiMode = api.useApi;

  const machine = useMemo(() => {
    const fromFleet = fleet.find((x) => x.id === mid);
    if (fromFleet) return fromFleet;
    const id = findMachine(mid);
    if (!id) return EMPTY_MACHINE;
    return {
      ...EMPTY_MACHINE,
      id: id.displayId,
      name: id.label,
      twinId: id.twinId,
      machineSerial: id.machineSerial,
    };
  }, [fleet, mid, findMachine]);
  const agg = useMemo(() => {
    const base = aggregateFleet(fleet, settings, actions);
    if (apiMode && api.indices) {
      return {
        ...base,
        pmIdx: api.indices.pm,
        enIdx: api.indices.energy,
        scIdx: api.indices.supply,
        opIdx: api.indices.ops,
      };
    }
    return base;
  }, [fleet, settings, actions, apiMode, api.indices]);

  const live = useMemo(() => {
    if (apiMode && scope === "machine" && api.live) {
      return api.live;
    }
    return {} as Record<string, LiveSeries>;
  }, [apiMode, scope, api.live]);

  const liveUpdatedAt = apiMode && scope === "machine" ? api.liveUpdatedAt : new Date(0);

  const persist = useCallback(
    (patch: Partial<PersistedState>) => {
      const next = {
        scope,
        domain,
        mid,
        actions,
        ...patch,
      };
      try {
        localStorage.setItem(OEM_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
    },
    [scope, domain, mid, actions],
  );

  useEffect(() => {
    if (!catalog.length) return;
    setMidState((current) => resolveMachineId(catalog, fleet, current));
  }, [catalog, fleet, registryId]);

  useEffect(() => {
    if (scope === "machine" && catalog.length) {
      setMidState((current) => resolveMachineId(catalog, fleet, current));
    }
  }, [scope, catalog, fleet]);

  useEffect(() => {
    persist({});
  }, [scope, domain, mid, actions, persist]);

  useEffect(() => {
    if (api.error && apiMode) toast.error(api.error);
  }, [api.error, apiMode]);

  const setScope = useCallback(
    (s: OemScope) => {
      setScopeState(s);
      if (s === "machine") {
        setMidState((current) => resolveMachineId(catalog, fleet, current));
      }
      if (location.pathname.startsWith("/oem-intelligence")) {
        persist({ scope: s });
      }
    },
    [catalog, fleet, location.pathname, persist],
  );

  const setDomain = useCallback(
    (d: OemDomain) => {
      navigate(oemPathForDomain(d));
      window.scrollTo(0, 0);
    },
    [navigate],
  );

  const setMid = useCallback((id: string) => {
    setMidState(id);
    setScopeState("machine");
  }, []);

  const pickMachine = useCallback(
    (id: string) => {
      setMidState(id);
      setScopeState("machine");
      if (!location.pathname.startsWith("/oem-intelligence")) {
        navigate(oemPathForDomain(domain));
      }
      window.scrollTo(0, 0);
    },
    [domain, location.pathname, navigate],
  );

  const saveSettings = useCallback(
    async (ns: OemSettings) => {
      await saveSettingsMutation.mutateAsync(ns);
    },
    [saveSettingsMutation],
  );

  const isQueued = useCallback(
    (type: OemActionType, id: string) =>
      actions.some((a) => a.type === type && a.mid === id && a.status !== "Done"),
    [actions],
  );

  const addAction = useCallback(
    (type: OemActionType, actionMid: string, text: string) => {
      if (type !== "trigger" && type !== "report" && isQueued(type, actionMid)) {
        return;
      }
      const item: OemAction = {
        id: "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        type,
        mid: actionMid,
        text,
        domain,
        domainLabel: OEM_DOMAIN_LABEL[domain],
        at: Date.now(),
        status: "Queued",
      };
      setActions((prev) => [item, ...prev].slice(0, 60));
      toast.success(
        type === "report" ? "Added to Reports queue" : "Queued for Vector Agents",
      );
    },
    [domain, isQueued],
  );

  const markActionDone = useCallback((id: string) => {
    setActions((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: "Done" as const } : a)),
    );
    toast.success("Marked done");
  }, []);

  const value: OemIntelligenceContextValue = {
    scope,
    domain,
    mid,
    settings,
    actions,
    fleet,
    machine,
    agg,
    live,
    liveUpdatedAt,
    settingsOpen,
    setSettingsOpen,
    setScope,
    setDomain,
    setMid,
    pickMachine,
    saveSettings,
    settingsLoading,
    settingsSaving: saveSettingsMutation.isPending,
    settingSources,
    addAction,
    markActionDone,
    isQueued,
    apiMode,
    apiLoading: api.loading,
    apiError: api.error,
    screen: api.screen,
    domainIndices: api.indices,
    domainKpis: api.screen.kpis,
    domainInsights: api.screen.insights,
    comparisonRows: api.screen.comparisonRows,
    refreshApi: api.refresh,
    activeRegistryId: api.activeRegistryId ?? registryKey,
  };

  return (
    <OemIntelligenceContext.Provider value={value}>{children}</OemIntelligenceContext.Provider>
  );
}

export function useOemIntelligence() {
  const ctx = useContext(OemIntelligenceContext);
  if (!ctx) {
    throw new Error("useOemIntelligence must be used within OemIntelligenceProvider");
  }
  return ctx;
}

export { apiTone };