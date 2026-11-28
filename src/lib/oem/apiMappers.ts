import { critThreshold, idxTone, mean, oee, supplyStatus } from "./engine";
import type { FleetMachine, OemSettings } from "./types";
import type { LiveSeries } from "./types";
import type { Tone } from "./types";
import type { OemKpiCard } from "@/lib/api/oemIntelligence";
import type { OemAction } from "./types";

export function apiTone(tone: string | undefined): Tone {
  if (tone === "crit" || tone === "warn" || tone === "ok" || tone === "plain") return tone;
  return "plain";
}

export function mapApiMachineRow(
  row: Record<string, unknown>,
  energyRow?: Record<string, unknown>,
): FleetMachine {
  const riskPct = row.risk_pct != null ? Number(row.risk_pct) : Number(row.risk ?? 0) * 100;
  const risk = riskPct > 1 ? riskPct / 100 : Number(row.risk ?? 0);
  const src = energyRow ?? row;
  const a = row.availability != null ? Number(row.availability) : null;
  const p = row.performance != null ? Number(row.performance) : null;
  const q = row.quality != null ? Number(row.quality) : null;
  const oeeVal = row.oee != null ? Number(row.oee) : null;

  let ap = 95;
  let pp = 95;
  let qp = 95;
  if (a != null && p != null && q != null) {
    ap = a;
    pp = p;
    qp = q;
  } else if (oeeVal != null && oeeVal > 0) {
    const root = Math.cbrt(oeeVal);
    ap = pp = qp = Math.min(99, Math.max(1, Math.round(root * 10)));
  }

  return {
    id: String(row.id ?? row.display_id ?? row.machine_id ?? "—"),
    name: String(row.name ?? row.id ?? "Machine"),
    risk: Number.isFinite(risk) ? risk : 0,
    rul: Number(row.rul ?? row.rul_days ?? 0) || 0,
    mode: String(row.mode ?? row.failure_mode ?? "—"),
    window: String(row.window ?? row.service_window ?? "—"),
    kw: Number(src.load_value ?? src.kw ?? row.kw ?? 0) || 0,
    idle: Number(src.idle_pct ?? src.idle ?? row.idle_pct ?? row.idle ?? 0) || 0,
    unit: String(src.load_unit ? `${src.load_value ?? ""} ${src.load_unit}`.trim() : row.unit ?? row.intensity ?? "kW"),
    drift: Number(src.drift_pct ?? src.drift ?? row.drift_pct ?? row.drift ?? 0) || 0,
    spare: String(row.spare ?? "—"),
    stock: row.stock != null ? Number(row.stock) : 0,
    lead: Number(row.lead_days ?? row.lead ?? 0) || 0,
    a: ap,
    p: pp,
    q: qp,
    loss: String(row.loss ?? row.top_loss ?? "—"),
    twinId: row.twin_id != null ? String(row.twin_id) : undefined,
    machineSerial: row.display_id != null ? String(row.display_id) : String(row.id ?? ""),
  };
}

export function mergeFleetMachines(
  planMachines: Record<string, unknown>[],
  energyProfile: Record<string, unknown>[],
): FleetMachine[] {
  const byId = new Map<string, Record<string, unknown>>();
  energyProfile.forEach((e) => {
    const id = String(e.id ?? "");
    if (id) byId.set(id, e);
  });
  return planMachines.map((m) => mapApiMachineRow(m, byId.get(String(m.id ?? ""))));
}

export function liveSignalsToSeries(
  payload: Record<string, unknown> | null,
  machineId: string,
): LiveSeries | null {
  const live = payload?.live_signals as { items?: { key?: string; points?: number[] }[] } | undefined;
  const items = live?.items;
  if (!items?.length) return null;

  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const item = items.find((i) => i.key && (i.key.includes(k) || String(i.key).toLowerCase().includes(k)));
      if (item?.points?.length) return item.points;
    }
    return null;
  };

  const vib = pick("vib") ?? items[0]?.points ?? [];
  const temp = pick("temp") ?? items[1]?.points ?? vib;
  const kw = pick("kw", "power", "load") ?? items[2]?.points ?? vib;

  return { vib, temp, kw };
}

export type ComparisonRow = {
  metric?: string;
  label?: string;
  mine?: number | string;
  median?: number | string;
  gap?: number | string;
  unit?: string;
  tone?: string;
};

export function buildOverviewIndexKpis(
  indices: { pm: number; energy: number; supply: number; ops: number },
  fleet: FleetMachine[],
  settings: OemSettings,
  actions: OemAction[] = [],
): OemKpiCard[] {
  const c = critThreshold(settings);
  const atRisk = fleet.filter((x) => x.risk >= c - 0.2).length;
  const totalKw = fleet.reduce((s, x) => s + x.kw, 0);
  const idleKw = fleet.reduce((s, x) => s + (x.kw * x.idle) / 100, 0);
  const idleShare = totalKw ? Math.round((idleKw / totalKw) * 10) / 10 : 0;
  const covered = fleet.filter((x) => supplyStatus(x, actions).tone === "ok").length;
  const meanOee = fleet.length ? Math.round(mean(fleet.map(oee)) * 10) / 10 : 0;

  return [
    {
      label: "Predictive Maintenance index",
      value: `${indices.pm}/100`,
      subtitle: `${atRisk} machines at elevated risk`,
      tone: idxTone(indices.pm),
    },
    {
      label: "Energy Optimization index",
      value: `${indices.energy}/100`,
      subtitle: `${idleShare}% of connected load is idle`,
      tone: idxTone(indices.energy),
    },
    {
      label: "Supply Chain index",
      value: `${indices.supply}/100`,
      subtitle: `${covered} of ${fleet.length} critical spares cover remaining life`,
      tone: idxTone(indices.supply),
    },
    {
      label: "Asset Operations index",
      value: `${indices.ops}/100`,
      subtitle: `Fleet mean OEE ${meanOee}%`,
      tone: idxTone(indices.ops),
    },
  ];
}

export function normalizeComparisonRows(data: Record<string, unknown> | null): ComparisonRow[] {
  const comp = data?.comparison as { rows?: unknown[] } | undefined;
  if (!comp?.rows) return [];
  return comp.rows
    .filter((r) => r && typeof r === "object")
    .map((r) => {
      const row = r as Record<string, unknown>;
      return {
        metric: String(row.metric ?? row.label ?? ""),
        label: String(row.label ?? row.metric ?? ""),
        mine: row.mine ?? row.this_machine,
        median: row.median ?? row.fleet_median,
        gap: row.gap ?? row.gap_label,
        unit: row.unit != null ? String(row.unit) : "",
        tone: row.tone != null ? String(row.tone) : undefined,
      };
    });
}