import { useMemo } from "react";
import { useDataset } from "@/contexts/DatasetContext";
import { useMachineCatalog } from "@/contexts/MachineCatalogContext";
import type { DatasetScope } from "@/lib/api/scope";

export interface AnalyticsScopeValue {
  registryId: number | null;
  fileName: string | null;
  displayName: string | null;
  machines: { twin_id: string; machine_serial: string; simulation_enabled: boolean }[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  kpiScope: (machineTwinId: string) => DatasetScope;
  mlScope: (machineTwinId: string) => DatasetScope | null;
}

export function useAnalyticsScope(): AnalyticsScopeValue {
  const { activeRegistryId, activeDataset, loading: datasetInitialLoading } = useDataset();
  const { catalog, loading: catalogLoading, error: catalogError, refresh, registryId } = useMachineCatalog();

  const fileName =
    activeDataset?.display_name ??
    activeDataset?.table_name?.replace(/^user_\d+__/, "") ??
    null;
  const displayName = activeDataset?.display_name ?? fileName;

  // Expose machines in the same shape DataModelling expects (twin_id, machine_serial, simulation_enabled)
  const machines = useMemo(
    () =>
      catalog.map((m) => ({
        twin_id: m.twinId,
        machine_serial: m.machineSerial,
        simulation_enabled: false,
      })),
    [catalog],
  );

  const kpiScope = useMemo(
    () =>
      (machineTwinId: string): DatasetScope => {
        const base: DatasetScope = {
          registry_id: activeRegistryId ?? undefined,
          file_name: fileName ?? undefined,
        };
        if (machineTwinId === "all") {
          return { ...base, all_machines: true, scope: "fleet" };
        }
        return { ...base, machine_id: machineTwinId, twin_id: machineTwinId, scope: "machine" };
      },
    [activeRegistryId, fileName],
  );

  const mlScope = useMemo(
    () =>
      (machineTwinId: string): DatasetScope | null => {
        if (!activeRegistryId || !fileName || !machineTwinId) return null;
        return {
          registry_id: activeRegistryId,
          file_name: fileName,
          machine_id: machineTwinId,
          twin_id: machineTwinId,
          scope: "machine",
        };
      },
    [activeRegistryId, fileName],
  );

  return useMemo(
    () => ({
      registryId: activeRegistryId,
      fileName,
      displayName,
      machines,
      loading: datasetInitialLoading || catalogLoading,
      error:
        catalogError ??
        (activeRegistryId == null && !datasetInitialLoading
          ? "No active dataset. Select a dataset in Data Ingestion first."
          : null),
      refresh,
      kpiScope,
      mlScope,
    }),
    [
      activeRegistryId,
      fileName,
      displayName,
      machines,
      datasetInitialLoading,
      catalogLoading,
      catalogError,
      refresh,
      kpiScope,
      mlScope,
    ],
  );
}
