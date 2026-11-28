import type { FleetMachine as DtFleetMachine, FleetRecord } from "@/lib/api/digitalTwin";

export interface MachineIdentity {
  /** Short UI id (M-001) — stored in sidebar `mid` */
  displayId: string;
  /** Canonical twin id (dataset__M-001) */
  twinId: string;
  /** Telemetry / pandas machine_id column */
  telemetryMachineId: string;
  machineSerial: string;
  fleetId?: string;
  label: string;
}

export function shortIdFromTwin(twinId: string, machineSerial?: string | null): string {
  if (machineSerial?.trim()) return machineSerial.trim();
  const sep = twinId.indexOf("__");
  if (sep >= 0) return twinId.slice(sep + 2);
  return twinId;
}

export function parseMachineCatalog(fleets: FleetRecord[]): MachineIdentity[] {
  const byDisplay = new Map<string, MachineIdentity>();
  for (const fleet of fleets) {
    for (const m of fleet.machines ?? []) {
      const row = m as DtFleetMachine;
      if (!row.twin_id) continue;
      const displayId = shortIdFromTwin(row.twin_id, row.machine_serial);
      const identity: MachineIdentity = {
        displayId,
        twinId: row.twin_id,
        telemetryMachineId: row.machine_id?.trim() || row.twin_id,
        machineSerial: row.machine_serial?.trim() || displayId,
        fleetId: fleet.fleet_id,
        label: displayId,
      };
      byDisplay.set(displayId, identity);
    }
  }
  return Array.from(byDisplay.values()).sort((a, b) =>
    a.displayId.localeCompare(b.displayId, undefined, { numeric: true }),
  );
}

export function findMachineIdentity(mid: string, catalog: MachineIdentity[]): MachineIdentity | null {
  if (!mid?.trim() || !catalog.length) return null;
  const key = mid.trim();
  return (
    catalog.find(
      (m) =>
        m.displayId === key ||
        m.twinId === key ||
        m.machineSerial === key ||
        m.telemetryMachineId === key ||
        m.twinId.endsWith(`__${key}`),
    ) ?? null
  );
}

export function resolveMachineApiParams(
  mid: string,
  catalog: MachineIdentity[],
): { twin_id: string; machine_serial: string; machine_id: string } | null {
  const m = findMachineIdentity(mid, catalog);
  if (!m) return null;
  return {
    twin_id: m.twinId,
    machine_serial: m.machineSerial,
    machine_id: m.telemetryMachineId,
  };
}

export function pickDefaultMachineId(catalog: MachineIdentity[], preferred?: string): string {
  if (preferred) {
    const m = findMachineIdentity(preferred, catalog);
    if (m) return m.displayId;
  }
  return catalog[0]?.displayId ?? "";
}