import type {
  FleetMachine,
  OemAction,
  OemActionType,
  OemDomain,
  OemSettings,
  Tone,
} from "./types";

export function r1(n: number) {
  return Math.round(n * 10) / 10;
}

export function mean(a: number[]) {
  return a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
}

export function median(a: number[]) {
  const s = a.slice().sort((x, y) => x - y);
  const h = Math.floor(s.length / 2);
  return s.length % 2 ? s[h] : r1((s[h - 1] + s[h]) / 2);
}

export function pct(r: number) {
  return Math.round(r * 100) + "%";
}

export function oee(x: FleetMachine) {
  return r1((x.a * x.p * x.q) / 10000);
}

export function eur(n: number) {
  return "€" + Math.round(n).toLocaleString("en-GB");
}

export function critThreshold(settings: OemSettings) {
  return settings.risk / 100;
}

export function riskTone(r: number, settings: OemSettings): Tone {
  const c = critThreshold(settings);
  return r >= c ? "crit" : r >= c - 0.2 ? "warn" : "ok";
}

export function rulTone(d: number): Tone {
  return d <= 14 ? "crit" : d <= 30 ? "warn" : "ok";
}

export function idleTone(i: number): Tone {
  return i >= 30 ? "crit" : i >= 20 ? "warn" : "ok";
}

export function driftTone(d: number): Tone {
  return d >= 10 ? "crit" : d >= 5 ? "warn" : "ok";
}

export function oeeTone(o: number, settings: OemSettings): Tone {
  const t = settings.oee;
  return o < t - 10 ? "crit" : o < t ? "warn" : "ok";
}

export function idxTone(v: number): Tone {
  return v < 60 ? "crit" : v < 75 ? "warn" : "ok";
}

export function isQueued(
  actions: OemAction[],
  type: OemActionType,
  id: string
) {
  return actions.some((a) => a.type === type && a.mid === id && a.status !== "Done");
}

export interface SupplyStatus {
  label: string;
  tone: Tone;
  score: number;
}

export function supplyStatus(
  x: FleetMachine,
  actions: OemAction[]
): SupplyStatus {
  if (isQueued(actions, "po", x.id) || isQueued(actions, "expedite", x.id)) {
    return { label: "On order", tone: "ok", score: 80 };
  }
  if (x.stock === 0 && x.lead >= x.rul) {
    return { label: "Expedite now", tone: "crit", score: 20 };
  }
  if (x.stock === 0) {
    return { label: "Order this week", tone: "warn", score: 55 };
  }
  if (x.stock < 2 && x.rul < 30) {
    return { label: "Low cover", tone: "warn", score: 60 };
  }
  return { label: "Covered", tone: "ok", score: 92 };
}

export function domainScores(
  x: FleetMachine,
  actions: OemAction[]
): [string, number][] {
  const s = supplyStatus(x, actions);
  return [
    ["Predictive Maintenance", Math.round(100 - x.risk * 100)],
    ["Energy", Math.max(5, Math.round(100 - x.idle * 1.5 - x.drift * 2))],
    ["Supply Chain", s.score],
    ["Asset Operations", Math.round(oee(x))],
  ];
}

export interface FleetAgg {
  f: FleetMachine[];
  totalKw: number;
  idleKw: number;
  idleShare: number;
  idleKwhDay: number;
  idleCost: number;
  recoverable: number;
  byRisk: FleetMachine[];
  top: FleetMachine;
  meanOee: number;
  bott: FleetMachine;
  covered: number;
  atRisk: FleetMachine[];
  pmIdx: number;
  enIdx: number;
  scIdx: number;
  opIdx: number;
}

export function aggregateFleet(
  fleet: FleetMachine[],
  settings: OemSettings,
  actions: OemAction[] = []
): FleetAgg {
  const f = fleet;
  const st = settings;
  const totalKw = f.reduce((s, x) => s + x.kw, 0);
  const idleKw = f.reduce((s, x) => s + (x.kw * x.idle) / 100, 0);
  const idleShare = totalKw ? r1((idleKw / totalKw) * 100) : 0;
  const idleKwhDay = Math.round(idleKw * st.hours);
  const idleCost = idleKw * st.hours * st.days * st.tariff;
  const byRisk = f.slice().sort((a, b) => b.risk - a.risk);
  const meanOee = r1(mean(f.map(oee)));
  const bott = f.slice().sort((a, b) => oee(a) - oee(b))[0];
  const c = critThreshold(st);
  const atRisk = f.filter((x) => x.risk >= c - 0.2);
  const covered = f.filter((x) => supplyStatus(x, actions).tone === "ok").length;

  return {
    f,
    totalKw,
    idleKw,
    idleShare,
    idleKwhDay,
    idleCost,
    recoverable: (idleCost * st.recover) / 100,
    byRisk,
    top: byRisk[0],
    meanOee,
    bott,
    covered,
    atRisk,
    pmIdx: Math.round(100 - mean(f.map((x) => x.risk)) * 100),
    enIdx: Math.max(0, Math.round(100 - idleShare * 2)),
    scIdx: f.length ? Math.round((covered / f.length) * 100) : 0,
    opIdx: Math.round(meanOee),
  };
}

export function getMachine(fleet: FleetMachine[], mid: string): FleetMachine | undefined {
  return fleet.find((x) => x.id === mid) ?? fleet[0];
}

export function seedLiveSeries(fleet: FleetMachine[]) {
  const live: Record<string, { vib: number[]; temp: number[]; kw: number[] }> = {};
  fleet.forEach((x) => {
    const v: number[] = [];
    const t: number[] = [];
    const k: number[] = [];
    const vb = 1 + x.risk * 7;
    const tb = 52 + x.risk * 26;
    const kb = x.kw * (1 + x.drift / 100);
    for (let i = 0; i < 40; i++) {
      const trend = (x.risk * i) / 40;
      v.push(r1(vb * (0.85 + trend * 0.3) + (Math.random() - 0.5) * 0.6));
      t.push(r1(tb + (Math.random() - 0.5) * 2 + trend * 3));
      k.push(r1(kb * (0.8 + Math.random() * 0.35)));
    }
    live[x.id] = { vib: v, temp: t, kw: k };
  });
  return live;
}

export function tickLiveSeries(
  live: Record<string, { vib: number[]; temp: number[]; kw: number[] }>,
  fleet: FleetMachine[]
) {
  const next = { ...live };
  fleet.forEach((x) => {
    const L = next[x.id];
    if (!L) return;
    const vb = 1 + x.risk * 7;
    const tb = 52 + x.risk * 26;
    const kb = x.kw * (1 + x.drift / 100);
    const push = (arr: number[], val: number) => {
      arr.push(r1(val));
      if (arr.length > 40) arr.shift();
    };
    push(L.vib, vb * (0.95 + x.risk * 0.25) + (Math.random() - 0.5) * 0.6);
    push(L.temp, tb + (Math.random() - 0.5) * 2 + x.risk * 2);
    push(L.kw, kb * (0.8 + Math.random() * 0.35));
  });
  return next;
}

export function sparkPoints(vals: number[], w = 220, h = 44) {
  if (!vals?.length) return "";
  const mn = Math.min(...vals);
  const mx = Math.max(...vals);
  const rg = mx - mn || 1;
  return vals
    .map((v, i) => {
      const x = ((i / (vals.length - 1)) * w).toFixed(1);
      const y = (h - 4 - ((v - mn) / rg) * (h - 8)).toFixed(1);
      return `${x},${y}`;
    })
    .join(" ");
}

export function parseDomainFromPath(path: string): OemDomain | null {
  const m = path.match(/^\/oem-intelligence(?:\/(overview|pm|energy|supply|ops))?/);
  if (!m) return null;
  return (m[1] as OemDomain) || "overview";
}

export function oemPathForDomain(domain: OemDomain) {
  return domain === "overview"
    ? "/oem-intelligence"
    : `/oem-intelligence/${domain}`;
}

export function isOemRoute(pathname: string) {
  return pathname.startsWith("/oem-intelligence");
}
