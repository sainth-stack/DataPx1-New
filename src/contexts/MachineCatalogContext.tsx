import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { useDataset } from "@/contexts/DatasetContext";
import { digitalTwinApi, type FleetRecord } from "@/lib/api/digitalTwin";
import {
  findMachineIdentity,
  parseMachineCatalog,
  resolveMachineApiParams,
  type MachineIdentity,
} from "@/lib/machineCatalog";
import { qk } from "@/lib/queryKeys";

interface MachineCatalogContextValue {
  catalog: MachineIdentity[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  findMachine: (mid: string) => MachineIdentity | null;
  apiParamsFor: (mid: string) => ReturnType<typeof resolveMachineApiParams>;
  registryId: number | null;
}

const MachineCatalogContext = createContext<MachineCatalogContextValue | null>(null);

async function fetchCatalogFleets(registryId: number): Promise<FleetRecord[]> {
  const res = await digitalTwinApi.listFleets({ registry_id: registryId });
  const fleets = (res.fleets ?? []).filter((f) => Number(f.registry_id) === registryId);
  return fleets;
}

export function MachineCatalogProvider({ children }: { children: ReactNode }) {
  const { activeRegistryId, loading: datasetLoading } = useDataset();

  const {
    data: fleets,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: qk.fleetsByRegistry(activeRegistryId),
    queryFn: () => fetchCatalogFleets(activeRegistryId!),
    enabled: !datasetLoading && activeRegistryId != null,
    staleTime: 10 * 60 * 1000,
    gcTime: 20 * 60 * 1000,
  });

  const catalog = useMemo(() => parseMachineCatalog(fleets ?? []), [fleets]);

  const error = useMemo(() => {
    if (queryError) return queryError instanceof Error ? queryError.message : "Failed to load machines";
    if (!isLoading && fleets && !catalog.length && activeRegistryId != null) {
      return "No digital-twin machines for this dataset. Complete Data Preparation / Digital Twin setup.";
    }
    return null;
  }, [queryError, isLoading, fleets, catalog, activeRegistryId]);

  const refresh = useCallback(async () => { await refetch(); }, [refetch]);

  const findMachine = useCallback((mid: string) => findMachineIdentity(mid, catalog), [catalog]);
  const apiParamsFor = useCallback(
    (mid: string) => resolveMachineApiParams(mid, catalog),
    [catalog],
  );

  const value = useMemo(
    (): MachineCatalogContextValue => ({
      catalog,
      loading: isLoading && !datasetLoading,
      error,
      refresh,
      findMachine,
      apiParamsFor,
      registryId: activeRegistryId,
    }),
    [catalog, isLoading, datasetLoading, error, refresh, findMachine, apiParamsFor, activeRegistryId],
  );

  return <MachineCatalogContext.Provider value={value}>{children}</MachineCatalogContext.Provider>;
}

export function useMachineCatalog() {
  const ctx = useContext(MachineCatalogContext);
  if (!ctx) throw new Error("useMachineCatalog must be used within MachineCatalogProvider");
  return ctx;
}
