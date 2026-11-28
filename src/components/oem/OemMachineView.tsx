import { useOemScreenHelpers, OemInsightsPanel } from "./oemScreenHelpers";
import { LoadingStatusBanner } from "@/components/dataset/PageLoadingSkeleton";
import { SkeletonKpiGrid, SkeletonTableBlock } from "@/components/dataset/PageLoadingSkeleton";
import { domainScores, supplyStatus } from "@/lib/oem/engine";
import { EnergyChart, LossChart } from "@/lib/oem/charts";
import { apiTone } from "@/lib/oem/apiMappers";
import { OemCrossDomainChain, OemLiveSignals } from "./OemSharedBlocks";
import { OemCard, OemChip, OemHandoff } from "./OemUi";
import { OemActionBtn } from "./OemTableHelpers";
import { OemColumns, OemDomainTabs, OemPageHeader } from "./OemShell";

function DomainBars({ scores }: { scores: [string, number][] }) {
  return (
    <div className="flex flex-col gap-2">
      {scores.map(([label, score]) => (
        <div
          key={label}
          className="grid grid-cols-[minmax(120px,190px)_1fr_84px] items-center gap-2.5"
        >
          <span className="truncate text-[13px]">{label}</span>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-[hsl(var(--oem-accent))]"
              style={{ width: `${Math.max(3, Math.min(100, score))}%` }}
            />
          </div>
          <span className="text-right text-[13px] font-semibold">{score}</span>
        </div>
      ))}
    </div>
  );
}

export function OemMachineView() {
  const {
    domain,
    machine: x,
    fleet,
    settings,
    actions,
    kpiRow,
    comparisonRows,
    apiLoading,
  } = useOemScreenHelpers();

  if (fleet.length === 0) {
    if (apiLoading) {
      return (
        <div className="space-y-4 pointer-events-none">
          <LoadingStatusBanner title="Loading machine view" subtitle="Live signals, comparison, and insights" />
          <SkeletonKpiGrid count={4} />
          <SkeletonTableBlock rows={4} />
        </div>
      );
    }
    return (
      <p className="text-sm text-muted-foreground">
        No machines found for this registry. Run data preparation / digital twin setup, then refresh.
      </p>
    );
  }
  const sp = supplyStatus(x, actions);

  const cmpTableRows =
    comparisonRows.length > 0
      ? comparisonRows.map((row, i) => (
          <tr key={`${row.metric}-${i}`}>
            <td className="border-b px-2.5 py-2">
              <b>{row.metric}</b>
            </td>
            <td className="border-b px-2.5 py-2">{String(row.mine ?? "—")}</td>
            <td className="border-b px-2.5 py-2">{String(row.median ?? "—")}</td>
            <td className="border-b px-2.5 py-2">
              <OemChip tone={apiTone(row.tone)}>{String(row.gap ?? "—")}</OemChip>
            </td>
          </tr>
        ))
      : [
          <tr key="empty">
            <td className="px-2.5 py-3 text-sm text-muted-foreground" colSpan={4}>
              No comparison data from the API yet.
            </td>
          </tr>,
        ];

  let headerTitle = "";
  let headerSub = "";
  let kpis: React.ReactNode = null;
  let mainExtra: React.ReactNode = null;
  if (domain === "overview") {
    headerTitle = `Machine Intelligence · ${x.id} ${x.name}`;
    headerSub =
      "One machine, four lenses. The chain shows how a single fault moves through maintenance, energy, spares and output.";
    kpis = kpiRow();
    mainExtra = (
      <OemCard title={`Cross-domain chain · ${x.id}`}>
        <OemCrossDomainChain machine={x} />
      </OemCard>
    );
  } else if (domain === "pm") {
    headerTitle = `Predictive Maintenance · ${x.id} ${x.name}`;
    headerSub =
      "Failure risk, remaining useful life and the recommended service window for this machine.";
    kpis = kpiRow();
  } else if (domain === "energy") {
    headerTitle = `Energy Optimization · ${x.id} ${x.name}`;
    headerSub = "Load, idle running and drift against this machine’s own baseline.";
    kpis = kpiRow();
    mainExtra = (
      <OemCard title={`24-hour load profile · ${x.id}`}>
        <div className="overflow-x-auto">
          <EnergyChart list={[x]} hours={settings.hours} />
        </div>
      </OemCard>
    );
  } else if (domain === "supply") {
    headerTitle = `Supply Chain Optimization · ${x.id} ${x.name}`;
    headerSub = "Is the critical spare for this machine on the shelf before its predicted failure?";
    kpis = kpiRow();
  } else {
    headerTitle = `Asset Operations Optimization · ${x.id} ${x.name}`;
    headerSub = "Availability, performance and quality for this machine, and where its time is lost.";
    kpis = kpiRow();
    mainExtra = (
      <OemCard title={`OEE and losses · ${x.id}`}>
        <div className="overflow-x-auto">
          <LossChart fleet={[x]} />
        </div>
      </OemCard>
    );
  }

  const main = (
    <>
      <OemLiveSignals machine={x} />
      {mainExtra}
      <OemCard title="This machine vs the fleet" note={`Fleet median across ${fleet.length} machines`}>
        <div className="overflow-x-auto">
          <table className="min-w-[480px] w-full border-collapse">
            <thead>
              <tr>
                {["Metric", "This machine", "Fleet median", "Gap"].map((h) => (
                  <th
                    key={h}
                    className="border-b px-2.5 py-2 text-left text-xs font-semibold text-muted-foreground"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{cmpTableRows}</tbody>
          </table>
        </div>
      </OemCard>
      <OemCard title="Machine health across the four domains" note="Score 0–100">
        <DomainBars scores={domainScores(x, actions)} />
      </OemCard>
    </>
  );

  const side = (
    <>
      <OemInsightsPanel title="Machine insights" />
      <OemCard title="Queue for this machine">
        <div className="flex flex-wrap gap-2">
          <OemActionBtn
            type="service"
            machine={x}
            label="Schedule service"
            text={`Service ${x.id} ${x.name} in the ${x.window.toLowerCase()}`}
          />
          {sp.tone === "crit" && (
            <OemActionBtn
              type="expedite"
              machine={x}
              label="Expedite spare"
              text={`Expedite ${x.spare} for ${x.id}`}
            />
          )}
          {sp.tone === "warn" && (
            <OemActionBtn
              type="po"
              machine={x}
              label="Raise PO"
              text={`Raise PO for ${x.spare} (${x.id})`}
            />
          )}
          {x.idle >= 20 && (
            <OemActionBtn
              type="standby"
              machine={x}
              label="Add standby rule"
              text={`Auto-standby rule for ${x.id} ${x.name}`}
            />
          )}
        </div>
      </OemCard>
      <OemHandoff />
    </>
  );

  return (
    <div className="flex flex-col gap-6">
      <OemPageHeader title={headerTitle} subtitle={headerSub} />
      <OemDomainTabs />
      {kpis}
      <OemColumns main={main} side={side} />
    </div>
  );
}
