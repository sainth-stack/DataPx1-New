import type { FleetMachine } from "@/lib/oem/types";
import { oee, supplyStatus } from "@/lib/oem/engine";
import { useOemIntelligence } from "@/contexts/OemIntelligenceContext";
import { OemCard } from "./OemUi";

export function OemCrossDomainChain({ machine: x }: { machine: FleetMachine }) {
  const { actions } = useOemIntelligence();
  const s = supplyStatus(x, actions);
  const steps = [
    [
      "Predictive Maintenance",
      `${x.mode}. Remaining useful life ${x.rul} days.`,
    ],
    [
      "Energy Optimization",
      (x.drift > 0
        ? `Drawing ${x.drift}% above its own baseline`
        : "Energy draw on baseline") + `; idle ${x.idle}% of run time.`,
    ],
    [
      "Supply Chain Optimization",
      `${x.spare}: ${x.stock} on hand, ${x.lead}-day lead time. ${s.label}.`,
    ],
    [
      "Asset Operations",
      `OEE ${oee(x)}%. Act in the ${x.window.toLowerCase()} to avoid an unplanned stop.`,
    ],
  ];

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-2.5">
      {steps.map(([title, body], i) => (
        <div key={i} className="flex flex-col gap-1.5 rounded-lg border bg-muted/40 p-3">
          <div className="flex items-center gap-2">
            <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[hsl(var(--oem-side))] text-[11px] font-bold text-white">
              {i + 1}
            </span>
            <span className="text-xs font-bold text-[hsl(var(--oem-accent-ink))]">{title}</span>
          </div>
          <p className="text-[13px]">{body}</p>
        </div>
      ))}
    </div>
  );
}

export function OemLiveSignals({ machine: x }: { machine: FleetMachine }) {
  const { live, liveUpdatedAt, apiMode } = useOemIntelligence();
  const L = live[x.id];
  const time = liveUpdatedAt.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const series = [
    ["vib", "Vibration", "mm/s"] as const,
    ["temp", "Temperature", "°C"] as const,
    ["kw", "Power", "kW"] as const,
  ];

  return (
    <OemCard
      title="Live signals"
      note={
        apiMode
          ? L
            ? `Telemetry from the connected dataset · updated ${time}`
            : "Waiting for live signals from the API…"
          : "Select a dataset to load live signals"
      }
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-2.5">
        {series.map(([key, label, unit]) => {
          const arr = L?.[key] ?? [];
          const last = arr[arr.length - 1];
          const pts =
            arr.length > 1
              ? arr
                  .map((v, i) => {
                    const mn = Math.min(...arr);
                    const mx = Math.max(...arr);
                    const rg = mx - mn || 1;
                    const w = 220;
                    const h = 44;
                    const px = (i / (arr.length - 1)) * w;
                    const py = h - 4 - ((v - mn) / rg) * (h - 8);
                    return `${px},${py}`;
                  })
                  .join(" ")
              : "";
          return (
            <div key={key} className="flex flex-col gap-1 rounded-lg border p-2.5">
              <span className="text-xs font-semibold text-muted-foreground">{label}</span>
              <span className="text-lg font-bold">
                {last != null ? `${last} ${unit}` : "—"}
              </span>
              {pts ? (
                <svg viewBox="0 0 220 44" width="100%" height={44} preserveAspectRatio="none">
                  <polyline
                    fill="none"
                    stroke="hsl(var(--oem-accent))"
                    strokeWidth={2}
                    points={pts}
                  />
                </svg>
              ) : null}
            </div>
          );
        })}
      </div>
      <span className="text-xs text-muted-foreground">Live · updated {time}</span>
    </OemCard>
  );
}
