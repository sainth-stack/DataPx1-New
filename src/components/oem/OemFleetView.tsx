import { useOemScreenHelpers, OemInsightsPanel } from "./oemScreenHelpers";
import {
  critThreshold,
  domainScores,
  eur,
  idxTone,
  mean,
  median,
  oee,
  oeeTone,
  pct,
  riskTone,
  r1,
  rulTone,
  idleTone,
  driftTone,
  supplyStatus,
} from "@/lib/oem/engine";
import {
  DumbbellChart,
  EnergyChart,
  GanttChart,
  LossChart,
  RiskBarList,
} from "@/lib/oem/charts";
import { OEM_DOMAIN_LABEL } from "@/lib/oem/constants";
import {
  OemActionQueue,
} from "./OemActionQueue";
import { OemCrossDomainChain } from "./OemSharedBlocks";
import {
  OemBtn,
  OemCard,
  OemChip,
  OemHandoff,
  OemKpi,
} from "./OemUi";
import { OemActionBtn, MachineTableRow } from "./OemTableHelpers";
import {
  OemColumns,
  OemDomainTabs,
  OemKpiRow,
  OemPageHeader,
} from "./OemShell";
import type { FleetMachine } from "@/lib/oem/types";
import { LoadingStatusBanner } from "@/components/dataset/PageLoadingSkeleton";
import { SkeletonKpiGrid, SkeletonTableBlock } from "@/components/dataset/PageLoadingSkeleton";

function FleetTable({
  cols,
  rows,
}: {
  cols: string[];
  rows: React.ReactNode[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-[620px] w-full border-collapse">
        <thead>
          <tr>
            {cols.map((c) => (
              <th
                key={c}
                scope="col"
                className="border-b px-2.5 py-2 text-left text-xs font-semibold text-muted-foreground whitespace-nowrap"
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}

function LossReasonBars({ fleet }: { fleet: FleetMachine[] }) {
  const reasons: Record<string, number> = {};
  fleet.forEach((x) => {
    reasons[x.loss] = (reasons[x.loss] || 0) + (100 - oee(x));
  });
  const rl = Object.entries(reasons)
    .map(([k, v]) => [k, v] as [string, number])
    .sort((a, b) => b[1] - a[1]);
  const rmax = rl.length ? rl[0][1] : 1;
  return (
    <div className="flex flex-col gap-2">
      {rl.map(([label, val]) => (
        <div
          key={label}
          className="grid grid-cols-[minmax(120px,190px)_1fr_84px] items-center gap-2.5"
        >
          <span className="truncate text-[13px]">{label}</span>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-[hsl(var(--oem-warn))]"
              style={{ width: `${(val / rmax) * 100}%` }}
            />
          </div>
          <span className="text-right text-[13px] font-semibold">{r1(val)} pts</span>
        </div>
      ))}
    </div>
  );
}

export function OemFleetView() {
  const { domain, agg, settings, actions, pickMachine, kpiRow, fleet, apiLoading } = useOemScreenHelpers();

  if (fleet.length === 0) {
    if (apiLoading) {
      return (
        <div className="space-y-4 pointer-events-none">
          <LoadingStatusBanner
            title="Loading fleet intelligence"
            subtitle="Predictive maintenance, energy, and twin data for your registry"
          />
          <SkeletonKpiGrid count={4} />
          <SkeletonTableBlock rows={5} />
        </div>
      );
    }
    return (
      <p className="text-sm text-muted-foreground">
        No machines found for this registry. Run data preparation / digital twin setup, then refresh.
      </p>
    );
  }
  const { f, byRisk, top, atRisk, bott, covered, meanOee, idleShare, idleKwhDay, idleCost, recoverable } =
    agg;
  const c = critThreshold(settings);

  let headerTitle = "";
  let headerSub = "";
  let kpis: React.ReactNode = null;
  let main: React.ReactNode = null;
  let side: React.ReactNode = null;

  if (domain === "overview") {
    headerTitle = "Machine Intelligence · factory fleet";
    headerSub =
      "Four intelligence domains across every connected machine. Start here, then open a domain or a single machine.";
    kpis = kpiRow();
    main = (
      <>
        {top ? (
          <OemCard
            title={`Top cross-domain risk · ${top.id} ${top.name}`}
            note="One root cause traced through all four domains"
          >
            <OemCrossDomainChain machine={top} />
            <div className="flex flex-wrap gap-2 pt-2">
              <OemBtn small onClick={() => pickMachine(top.id)}>
                Open {top.id}
              </OemBtn>
              <OemActionBtn
                type="service"
                machine={top}
                label="Schedule service"
                text={`Service ${top.id} ${top.name} in the ${top.window.toLowerCase()}`}
              />
              <OemActionBtn
                type="expedite"
                machine={top}
                label="Expedite spare"
                text={`Expedite ${top.spare} for ${top.id}`}
              />
            </div>
          </OemCard>
        ) : null}
        <OemCard title="Fleet matrix" note="Every machine across four domains">
          <FleetTable
            cols={["Machine", "Maintenance (RUL)", "Energy (idle)", "Spares", "OEE"]}
            rows={byRisk.map((x) => {
              const s = supplyStatus(x, actions);
              return (
                <MachineTableRow
                  key={x.id}
                  machine={x}
                  cells={[
                    <OemChip key="rul" tone={rulTone(x.rul)}>
                      {x.rul} days
                    </OemChip>,
                    <OemChip key="idle" tone={idleTone(x.idle)}>
                      {x.idle}%
                    </OemChip>,
                    <OemChip key="sp" tone={s.tone}>
                      {s.label}
                    </OemChip>,
                    <OemChip key="oee" tone={oeeTone(oee(x), settings)}>
                      {oee(x)}%
                    </OemChip>,
                  ]}
                />
              );
            })}
          />
        </OemCard>
        <OemCard title="Machines needing attention" note="Ranked by failure risk">
          <RiskBarList fleet={byRisk} settings={settings} />
        </OemCard>
      </>
    );
    side = (
      <>
        <OemInsightsPanel title="Fleet insights" />
        <OemActionQueue />
        <OemHandoff />
      </>
    );
  } else if (domain === "pm") {
    const soon = f.filter((x) => x.rul <= 14);
    headerTitle = "Predictive Maintenance · factory fleet";
    headerSub =
      "Failure risk and remaining useful life for every machine, so maintenance is planned as a fleet rather than one asset at a time.";
    kpis = kpiRow();
    main = (
      <>
        <OemCard title="Service timeline" note="Bar = remaining useful life · diamond = latest service date">
          <div className="overflow-x-auto">
            <GanttChart fleet={byRisk} />
          </div>
        </OemCard>
        <OemCard title="Maintenance plan" note="Queue service directly to Vector Agents">
          <FleetTable
            cols={["Machine", "Failure risk", "Remaining life", "Leading failure mode", "Window", ""]}
            rows={byRisk.map((x) => (
              <MachineTableRow
                key={x.id}
                machine={x}
                cells={[
                  <OemChip key="r" tone={riskTone(x.risk, settings)}>
                    {pct(x.risk)}
                  </OemChip>,
                  <OemChip key="ru" tone={rulTone(x.rul)}>
                    {x.rul} days
                  </OemChip>,
                  x.mode,
                  x.window,
                  <OemActionBtn
                    key="a"
                    type="service"
                    machine={x}
                    label="Schedule"
                    text={`Service ${x.id} ${x.name} in the ${x.window.toLowerCase()}`}
                  />,
                ]}
              />
            ))}
          />
        </OemCard>
      </>
    );
    side = (
      <>
        <OemInsightsPanel title="Fleet insights" />
        <OemHandoff />
      </>
    );
  } else if (domain === "energy") {
    const drifting = f.filter((x) => x.drift >= 5);
    const byKw = f.slice().sort((a, b) => b.kw - a.kw);
    headerTitle = "Energy Optimization · factory fleet";
    headerSub =
      "Where the factory’s energy goes, how much is spent idling, and which machines are drawing more than their own baseline.";
    kpis = kpiRow();
    main = (
      <>
        <OemCard title="24-hour load profile" note={`Fleet, production window of ${settings.hours} hours`}>
          <div className="overflow-x-auto">
            <EnergyChart list={f} hours={settings.hours} />
          </div>
        </OemCard>
        <OemCard title="Energy profile by machine" note="Standby rules are queued to Vector Agents">
          <FleetTable
            cols={["Machine", "Avg load", "Idle share", "Intensity", "Drift vs baseline", "Idle cost / yr", ""]}
            rows={byKw.map((x) => {
              const cost = ((x.kw * x.idle) / 100) * settings.hours * settings.days * settings.tariff;
              return (
                <MachineTableRow
                  key={x.id}
                  machine={x}
                  cells={[
                    `${x.kw} kW`,
                    <OemChip key="i" tone={idleTone(x.idle)}>
                      {x.idle}%
                    </OemChip>,
                    x.unit,
                    <OemChip key="d" tone={driftTone(x.drift)}>
                      +{x.drift}%
                    </OemChip>,
                    eur(cost),
                    x.idle >= 20 ? (
                      <OemActionBtn
                        key="s"
                        type="standby"
                        machine={x}
                        label="Add standby rule"
                        text={`Auto-standby rule for ${x.id} ${x.name}`}
                      />
                    ) : (
                      ""
                    ),
                  ]}
                />
              );
            })}
          />
        </OemCard>
      </>
    );
    side = (
      <>
        <OemInsightsPanel title="Fleet insights" />
        <OemHandoff />
      </>
    );
  } else if (domain === "supply") {
    const critL = f.filter((x) => supplyStatus(x, actions).tone === "crit");
    const warnL = f.filter((x) => supplyStatus(x, actions).tone === "warn");
    const byGap = f.slice().sort((a, b) => b.lead - b.rul - (a.lead - a.rul));
    headerTitle = "Supply Chain Optimization · factory fleet";
    headerSub =
      "Critical spares checked against each machine’s remaining useful life, so parts arrive before the failure does.";
    kpis = kpiRow();
    main = (
      <>
        <OemCard title="Lead time vs remaining useful life" note="Sorted by largest gap">
          <div className="overflow-x-auto">
            <DumbbellChart fleet={byGap} />
          </div>
        </OemCard>
        <OemCard title="Spares readiness" note="Purchase actions are queued to Vector Agents">
          <FleetTable
            cols={["Machine", "Critical spare", "On hand", "Lead time", "Remaining life", "Status", ""]}
            rows={byGap.map((x) => {
              const s = supplyStatus(x, actions);
              const btn =
                s.tone === "crit" ? (
                  <OemActionBtn
                    type="expedite"
                    machine={x}
                    label="Expedite"
                    text={`Expedite ${x.spare} for ${x.id}`}
                  />
                ) : s.tone === "warn" ? (
                  <OemActionBtn
                    type="po"
                    machine={x}
                    label="Raise PO"
                    text={`Raise PO for ${x.spare} (${x.id})`}
                  />
                ) : (
                  ""
                );
              return (
                <MachineTableRow
                  key={x.id}
                  machine={x}
                  cells={[
                    x.spare,
                    <OemChip key="st" tone={x.stock === 0 ? "warn" : "plain"}>
                      {x.stock}
                    </OemChip>,
                    `${x.lead} days`,
                    <OemChip key="ru" tone={rulTone(x.rul)}>
                      {x.rul} days
                    </OemChip>,
                    <OemChip key="sl" tone={s.tone}>
                      {s.label}
                    </OemChip>,
                    btn,
                  ]}
                />
              );
            })}
          />
        </OemCard>
      </>
    );
    side = (
      <>
        <OemInsightsPanel title="Fleet insights" />
        <OemHandoff />
      </>
    );
  } else {
    const byO = f.slice().sort((a, b) => oee(a) - oee(b));
    const reasons: Record<string, number> = {};
    f.forEach((x) => {
      reasons[x.loss] = (reasons[x.loss] || 0) + (100 - oee(x));
    });
    const rl = Object.entries(reasons)
      .map(([k, v]) => [k, v] as [string, number])
      .sort((a, b) => b[1] - a[1]);
    headerTitle = "Asset Operations Optimization · factory fleet";
    headerSub =
      "Availability, performance and quality for every machine, showing where output is lost and why.";
    kpis = kpiRow();
    main = (
      <>
        <OemCard title="OEE and losses by machine" note="Lowest OEE first">
          <div className="overflow-x-auto">
            <LossChart fleet={byO} />
          </div>
        </OemCard>
        <OemCard title="Loss reasons" note="Lost OEE points, summed across the fleet">
          <LossReasonBars fleet={f} />
        </OemCard>
        <OemCard title="OEE breakdown">
          <FleetTable
            cols={["Machine", "Availability", "Performance", "Quality", "OEE", "Top loss"]}
            rows={byO.map((x) => (
              <MachineTableRow
                key={x.id}
                machine={x}
                cells={[
                  `${x.a}%`,
                  `${x.p}%`,
                  `${x.q}%`,
                  <OemChip key="o" tone={oeeTone(oee(x), settings)}>
                    {oee(x)}%
                  </OemChip>,
                  x.loss,
                ]}
              />
            ))}
          />
        </OemCard>
      </>
    );
    side = (
      <>
        <OemInsightsPanel title="Fleet insights" />
        <OemHandoff />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <OemPageHeader title={headerTitle} subtitle={headerSub} />
      <OemDomainTabs />
      {kpis}
      <OemColumns main={main} side={side} />
    </div>
  );
}
