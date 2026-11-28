import { useMemo } from "react";
import { useDataset } from "@/contexts/DatasetContext";

export type DatasetScopePhase = "loading" | "missing" | "ready";

/** Unified dataset selection state for registry-scoped pages (dashboard, OEM, reports, etc.). */
export function useDatasetScope() {
  const ctx = useDataset();
  const { activeRegistryId, activeDatasetId, activeDataset, loading, switching, refreshing, error } =
    ctx;

  const phase = useMemo((): DatasetScopePhase => {
    if (loading || switching) return "loading";
    if (activeRegistryId == null) return "missing";
    return "ready";
  }, [loading, switching, activeRegistryId]);

  return {
    ...ctx,
    phase,
    /** True while datasets API has not resolved the active registry yet (do not show "select dataset"). */
    datasetPending: phase === "loading",
    datasetReady: phase === "ready",
  };
}

export type DatasetScopeState = ReturnType<typeof useDatasetScope>;