import { useMemo } from "react";
import { useMachineCatalog } from "@/contexts/MachineCatalogContext";
import { useOemIntelligence } from "@/contexts/OemIntelligenceContext";
import { findMachineIdentity } from "@/lib/machineCatalog";

export interface TwinLikeMachine {
  twin_id: string;
  machine_id?: string;
  machine_serial?: string | null;
}

/** Map sidebar machine id to digital-twin twin_id using the live catalog. */
export function resolveTwinId(mid: string, machines: TwinLikeMachine[]): string {
  if (!machines.length) return mid;
  const match = machines.find(
    (m) =>
      m.twin_id === mid ||
      m.machine_id === mid ||
      (m.machine_serial != null && m.machine_serial === mid) ||
      (mid && m.twin_id.endsWith(`__${mid}`)),
  );
  return match?.twin_id ?? machines[0].twin_id;
}

/** Map sidebar machine id to dashboard roster machine_id. */
export function resolveRosterMachineId(
  mid: string,
  roster: { machine_id: string; twin_id?: string; display_id?: string }[],
): string {
  if (!roster.length) return mid;
  const match = roster.find(
    (r) => r.machine_id === mid || r.twin_id === mid || r.display_id === mid,
  );
  return match?.machine_id ?? roster[0].machine_id;
}

export function resolveRosterDisplayId(
  mid: string,
  roster: { machine_id: string; twin_id?: string; display_id?: string }[],
): string {
  const match = roster.find(
    (r) => r.machine_id === mid || r.twin_id === mid || r.display_id === mid,
  );
  return match?.display_id ?? match?.machine_id ?? mid;
}

/**
 * Sidebar Intelligence scope drives fleet vs machine for dataset-scoped pages.
 */
export function useSidebarMachineScope() {
  const { scope, mid } = useOemIntelligence();
  const { catalog, apiParamsFor } = useMachineCatalog();
  const isFleetScope = scope === "fleet";
  const isMachineScope = scope === "machine";

  const identity = useMemo(
    () => (isMachineScope ? findMachineIdentity(mid, catalog) : null),
    [isMachineScope, mid, catalog],
  );

  const machineTwinId = useMemo(() => {
    if (isFleetScope) return "all";
    const params = apiParamsFor(mid);
    if (params?.twin_id) return params.twin_id;
    return resolveTwinId(
      mid,
      catalog.map((m) => ({
        twin_id: m.twinId,
        machine_id: m.telemetryMachineId,
        machine_serial: m.machineSerial,
      })),
    );
  }, [isFleetScope, mid, catalog, apiParamsFor]);

  return {
    scope,
    mid,
    isFleet: isFleetScope,
    isMachine: isMachineScope,
    machineTwinId,
    kpiMachineKey: machineTwinId,
    identity,
    telemetryMachineId: identity?.telemetryMachineId ?? null,
    apiParams: isMachineScope ? apiParamsFor(mid) : null,
  };
}