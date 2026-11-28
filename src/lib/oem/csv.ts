import { FLEET_CSV_COLS, FLEET_CSV_NUMERIC } from "./constants";
import type { FleetMachine } from "./types";

function csvCell(v: unknown) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function fleetToCsv(fleet: FleetMachine[]) {
  const header = FLEET_CSV_COLS.join(",");
  const rows = fleet.map((x) =>
    FLEET_CSV_COLS.map((c) => csvCell(x[c as keyof FleetMachine])).join(",")
  );
  return header + "\n" + rows.join("\n") + "\n";
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = false;
      } else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(cur);
      cur = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur);
      cur = "";
      if (row.some((s) => s.trim() !== "")) rows.push(row);
      row = [];
    } else cur += c;
  }
  if (cur !== "" || row.length) {
    row.push(cur);
    if (row.some((s) => s.trim() !== "")) rows.push(row);
  }
  return rows;
}

export function parseFleetCsv(text: string): FleetMachine[] {
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error("The file has no data rows.");
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const miss = FLEET_CSV_COLS.filter((c) => head.indexOf(c) < 0);
  if (miss.length) {
    throw new Error("Missing columns: " + miss.join(", ") + ".");
  }
  const numericSet = new Set<string>(FLEET_CSV_NUMERIC);
  const out = rows.slice(1).map((r, ri) => {
    const o: Record<string, string | number> = {};
    FLEET_CSV_COLS.forEach((c) => {
      const v = (r[head.indexOf(c)] ?? "").trim();
      if (numericSet.has(c)) {
        const n = parseFloat(v);
        if (Number.isNaN(n)) {
          throw new Error(`Row ${ri + 2}: ${c} must be a number.`);
        }
        o[c] = n;
      } else {
        o[c] = v.slice(0, 80);
      }
    });
    const m = o as unknown as FleetMachine;
    if ((o.risk as number) > 1) m.risk = (o.risk as number) / 100;
    if (!m.id) throw new Error(`Row ${ri + 2}: id is empty.`);
    return m;
  });
  if (out.length > 200) throw new Error("Import up to 200 machines at a time.");
  return out;
}

export function downloadFleetCsv(fleet: FleetMachine[]) {
  const blob = new Blob([fleetToCsv(fleet)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "px1-oem-fleet.csv";
  a.click();
  URL.revokeObjectURL(url);
}
