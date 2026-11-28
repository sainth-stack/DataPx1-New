import type { ReactNode } from "react";
import { useOemIntelligence } from "@/contexts/OemIntelligenceContext";
import type { OemPlainInsights } from "@/lib/api/oemIntelligence";
import { OemApiKpiRow, OemInsights } from "./OemUi";
import { OemKpiRow } from "./OemShell";

export function useOemScreenHelpers() {
  const ctx = useOemIntelligence();
  const pickInsights = (title: string) => {
    if (ctx.apiMode) {
      const ins = ctx.domainInsights;
      return (
        <OemInsights
          title={title}
          see={ins?.see ?? []}
          issues={ins?.issues ?? []}
          actions={ins?.actions ?? []}
        />
      );
    }
    return null;
  };

  const kpiRow = () =>
    ctx.apiMode && ctx.domainKpis.length ? (
      <OemKpiRow>
        <OemApiKpiRow kpis={ctx.domainKpis} />
      </OemKpiRow>
    ) : ctx.apiLoading ? (
      <p className="text-sm text-muted-foreground">Loading KPIs…</p>
    ) : null;

  return { ...ctx, pickInsights, kpiRow };
}

export function OemInsightsPanel({ title }: { title: string }) {
  const { apiMode, domainInsights, apiLoading } = useOemIntelligence();
  if (!apiMode) return null;
  if (apiLoading && !domainInsights) {
    return <p className="text-sm text-muted-foreground">Loading insights…</p>;
  }
  const data = domainInsights ?? { see: [], issues: [], actions: [] };
  return (
    <OemInsights title={title} see={data.see} issues={data.issues} actions={data.actions} />
  );
}