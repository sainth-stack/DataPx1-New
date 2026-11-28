import type { FleetMachine } from "./types";
import { pct, riskTone, r1, rulTone } from "./engine";

const BAR_COLORS: Record<string, string> = {
  crit: "hsl(var(--oem-crit))",
  warn: "hsl(var(--oem-warn))",
  ok: "hsl(var(--oem-accent))",
};

export function GanttChart({ fleet }: { fleet: FleetMachine[] }) {
  const W = 760;
  const rowH = 30;
  const top = 26;
  const left = 200;
  const H = top + fleet.length * rowH + 10;
  const maxD = Math.max(45, Math.max(...fleet.map((x) => x.rul)) + 5);
  const sx = (d: number) => left + ((W - left - 20) * d) / maxD;
  const ticks = [0, 7, 14, 21, 30, 45, 60, 90].filter((d) => d <= maxD);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Service timeline">
      {ticks.map((d) => (
        <g key={d}>
          <line
            x1={sx(d)}
            y1={top - 6}
            x2={sx(d)}
            y2={H - 6}
            stroke="hsl(var(--border))"
          />
          <text
            x={sx(d)}
            y={14}
            fontSize={11}
            fill="hsl(var(--muted-foreground))"
            textAnchor="middle"
          >
            {d === 0 ? "Today" : `${d}d`}
          </text>
        </g>
      ))}
      {fleet.map((x, i) => {
        const y = top + i * rowH;
        const t = rulTone(x.rul);
        const end = sx(x.rul);
        const svc = sx(Math.max(0, x.rul - 2));
        const label = `${x.id} ${x.name}`.slice(0, 28);
        return (
          <g key={x.id}>
            <text x={0} y={y + 18} fontSize={12} fill="hsl(var(--foreground))">
              {label}
            </text>
            <rect
              x={left}
              y={y + 8}
              width={Math.max(2, end - left)}
              height={12}
              rx={6}
              fill={BAR_COLORS[t]}
              opacity={0.85}
            />
            <rect
              x={svc - 5}
              y={y + 9}
              width={10}
              height={10}
              transform={`rotate(45 ${svc} ${y + 14})`}
              fill="hsl(var(--foreground))"
            />
          </g>
        );
      })}
    </svg>
  );
}

export function EnergyChart({
  list,
  hours,
}: {
  list: FleetMachine[];
  hours: number;
}) {
  const W = 760;
  const H = 220;
  const left = 36;
  const bottom = 24;
  const top = 10;
  const bw = (W - left - 10) / 24;
  let start = Math.round((24 - hours) / 2) + 2;
  if (start < 0) start = 0;
  const data: [number, number, number][] = [];
  for (let h = 0; h < 24; h++) {
    const on = h >= start && h < start + hours;
    let prod = 0;
    let idle = 0;
    let off = 0;
    list.forEach((x) => {
      if (on) {
        const shape =
          0.85 + 0.15 * Math.sin(((h - start) / Math.max(1, hours)) * Math.PI);
        prod += x.kw * (1 - x.idle / 100) * shape;
        idle += (x.kw * x.idle) / 100;
      } else {
        off += x.kw * 0.12;
      }
    });
    data.push([prod, idle, off]);
  }
  const mx = Math.max(...data.map((d) => d[0] + d[1] + d[2])) || 1;
  const sy = (v: number) => ((H - bottom - top) * v) / mx;

  return (
    <div className="space-y-3">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="24-hour load profile">
        {[0, 0.5, 1].map((f) => {
          const y = H - bottom - sy(mx * f);
          return (
            <g key={f}>
              <line x1={left} x2={W} y1={y} y2={y} stroke="hsl(var(--border))" />
              <text
                x={left - 6}
                y={y + 4}
                fontSize={10}
                fill="hsl(var(--muted-foreground))"
                textAnchor="end"
              >
                {Math.round(mx * f)}
              </text>
            </g>
          );
        })}
        {data.map((d, h) => {
          const x = left + h * bw + 2;
          let y = H - bottom;
          const layers: [number, string][] = [
            [d[2], "hsl(var(--border))"],
            [d[0], "hsl(var(--oem-accent))"],
            [d[1], "hsl(var(--oem-crit))"],
          ];
          return (
            <g key={h}>
              {layers.map(([val, fill], li) => {
                const hh = sy(val);
                if (hh <= 0) return null;
                y -= hh;
                return (
                  <rect
                    key={li}
                    x={x}
                    y={y}
                    width={bw - 4}
                    height={hh}
                    fill={fill}
                  />
                );
              })}
              {h % 3 === 0 && (
                <text
                  x={x + bw / 2 - 2}
                  y={H - 6}
                  fontSize={10}
                  fill="hsl(var(--muted-foreground))"
                  textAnchor="middle"
                >
                  {String(h).padStart(2, "0")}:00
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span>
          <i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[hsl(var(--oem-accent))]" />
          Productive load
        </span>
        <span>
          <i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[hsl(var(--oem-crit))]" />
          Idle load
        </span>
        <span>
          <i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-border" />
          Off-shift base load
        </span>
        <span>kW</span>
      </div>
    </div>
  );
}

export function DumbbellChart({ fleet }: { fleet: FleetMachine[] }) {
  const W = 760;
  const rowH = 30;
  const top = 26;
  const left = 200;
  const H = top + fleet.length * rowH + 10;
  const maxD =
    Math.max(30, Math.max(...fleet.map((x) => Math.max(x.rul, x.lead))) + 5);
  const sx = (d: number) => left + ((W - left - 20) * d) / maxD;
  const ticks = [0, 10, 20, 30, 60, 90].filter((d) => d <= maxD);

  return (
    <div className="space-y-3">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Lead time vs RUL">
        {ticks.map((d) => (
          <g key={d}>
            <line
              x1={sx(d)}
              y1={top - 6}
              x2={sx(d)}
              y2={H - 6}
              stroke="hsl(var(--border))"
            />
            <text
              x={sx(d)}
              y={14}
              fontSize={11}
              fill="hsl(var(--muted-foreground))"
              textAnchor="middle"
            >
              {d}d
            </text>
          </g>
        ))}
        {fleet.map((x, i) => {
          const y = top + i * rowH + 14;
          const bad = x.stock === 0 && x.lead >= x.rul;
          const c = bad ? "hsl(var(--oem-crit))" : "hsl(var(--oem-accent))";
          const label = `${x.id} ${x.spare}`.slice(0, 28);
          return (
            <g key={x.id}>
              <text x={0} y={y + 4} fontSize={12} fill="hsl(var(--foreground))">
                {label}
              </text>
              <line
                x1={sx(Math.min(x.lead, x.rul))}
                x2={sx(Math.max(x.lead, x.rul))}
                y1={y}
                y2={y}
                stroke={c}
                strokeWidth={3}
              />
              <circle
                cx={sx(x.rul)}
                cy={y}
                r={6}
                fill="hsl(var(--card))"
                stroke="hsl(var(--foreground))"
                strokeWidth={2}
              />
              <circle cx={sx(x.lead)} cy={y} r={6} fill={c} />
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span>Spare lead time (filled dot)</span>
        <span>Remaining useful life (ring)</span>
        <span>Critical gap when spare arrives after predicted failure</span>
      </div>
    </div>
  );
}

export function LossChart({ fleet }: { fleet: FleetMachine[] }) {
  const W = 760;
  const rowH = 28;
  const top = 8;
  const left = 200;
  const H = top + fleet.length * rowH + 8;
  const span = W - left - 60;

  return (
    <div className="space-y-3">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="OEE and losses">
        {fleet.map((x, i) => {
          const y = top + i * rowH;
          const aL = 100 - x.a;
          const pL = (x.a * (100 - x.p)) / 100;
          const qL = (x.a * x.p * (100 - x.q)) / 10000;
          const o = r1((x.a * x.p * x.q) / 10000);
          let xx = left;
          const segments: [number, string][] = [
            [o, "hsl(var(--oem-accent))"],
            [qL, "hsl(var(--muted-foreground))"],
            [pL, "hsl(var(--oem-warn))"],
            [aL, "hsl(var(--oem-crit))"],
          ];
          return (
            <g key={x.id}>
              <text x={0} y={y + 15} fontSize={12} fill="hsl(var(--foreground))">
                {`${x.id} ${x.name}`.slice(0, 28)}
              </text>
              {segments.map(([val, fill], si) => {
                const w = (span * val) / 100;
                const rect = (
                  <rect
                    key={si}
                    x={xx}
                    y={y + 5}
                    width={Math.max(0, w)}
                    height={14}
                    fill={fill}
                  />
                );
                xx += w;
                return rect;
              })}
              <text
                x={W - 4}
                y={y + 16}
                fontSize={12}
                fontWeight={600}
                fill="hsl(var(--foreground))"
                textAnchor="end"
              >
                {o}%
              </text>
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span>OEE</span>
        <span>Availability loss</span>
        <span>Performance loss</span>
        <span>Quality loss</span>
      </div>
    </div>
  );
}

export function RiskBarList({
  fleet,
  settings,
}: {
  fleet: FleetMachine[];
  settings: import("./types").OemSettings;
}) {
  return (
    <div className="flex flex-col gap-2">
      {fleet.map((x) => {
        const tone = riskTone(x.risk, settings);
        const w = Math.max(3, Math.min(100, x.risk * 100));
        return (
          <div
            key={x.id}
            className="grid grid-cols-[minmax(120px,190px)_1fr_84px] items-center gap-2.5"
          >
            <span className="truncate text-[13px]" title={`${x.id} ${x.name}`}>
              {x.id} {x.name}
            </span>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${w}%`,
                  background: BAR_COLORS[tone],
                }}
              />
            </div>
            <span className="text-right text-[13px] font-semibold">{pct(x.risk)}</span>
          </div>
        );
      })}
    </div>
  );
}
