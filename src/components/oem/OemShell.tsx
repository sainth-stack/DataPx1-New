import { useOemIntelligence } from "@/contexts/OemIntelligenceContext";
import { useMachineCatalog } from "@/contexts/MachineCatalogContext";
import { OEM_DOMAIN_LABEL, OEM_DOMAIN_SIGNALS, OEM_DOMAINS } from "@/lib/oem/constants";
import { cn } from "@/lib/utils";
import type { OemDomain } from "@/lib/oem/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function OemMachineSelect({
  className,
  variant = "default",
}: {
  className?: string;
  variant?: "default" | "sidebar";
}) {
  const { mid, setMid, fleet } = useOemIntelligence();
  const { catalog, loading: catalogLoading } = useMachineCatalog();
  const isSidebar = variant === "sidebar";

  const options = catalog.map((c) => {
    const oem = fleet.find((f) => f.id === c.displayId);
    return {
      value: c.displayId,
      label: oem?.name ? `${c.displayId} · ${oem.name}` : c.label,
    };
  });

  return (
    <div className={cn("flex w-full flex-col gap-1", className)}>
      <label
        htmlFor="oem-msel-trigger"
        className={cn(
          "text-xs font-semibold",
          isSidebar
            ? "sr-only"
            : "text-muted-foreground"
        )}
      >
        Machine
      </label>
      <Select
        value={mid && options.some((o) => o.value === mid) ? mid : undefined}
        onValueChange={(id) => setMid(id)}
        disabled={catalogLoading || options.length === 0}
      >
        <SelectTrigger
          id="oem-msel-trigger"
          className={cn(
            "h-8 w-full text-[11px] font-medium",
            isSidebar
              ? "rounded-[6px] border-[hsl(var(--oem-side-line))] bg-[hsl(var(--oem-side))] text-[hsl(var(--oem-side-ink))] focus:ring-[hsl(var(--oem-accent))]"
              : "bg-card text-xs"
          )}
        >
          <SelectValue
            placeholder={
              catalogLoading ? "Loading machines…" : options.length ? "Select a machine" : "No machines"
            }
          />
        </SelectTrigger>
        <SelectContent>
          {options.map((x) => (
            <SelectItem key={x.value} value={x.value}>
              {x.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function OemPageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
  breadcrumbSuffix?: string;
}) {
  const { fleet, setSettingsOpen, liveUpdatedAt, apiMode, activeRegistryId } = useOemIntelligence();
  const time = liveUpdatedAt.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1.5 text-xs font-semibold">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
          Live · {time}
        </span>
        <span className="rounded-full bg-muted px-2.5 py-1.5 text-xs font-semibold">
          {apiMode
            ? `API fleet · registry ${activeRegistryId ?? "—"} · ${fleet.length} machines`
            : "No dataset selected"}
        </span>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="inline-flex min-h-[38px] items-center rounded-lg border bg-card px-3 text-[13px] font-semibold hover:border-[hsl(var(--oem-accent))]"
        >
          Settings
        </button>
      </div>
    </div>
  );
}

export function OemDomainTabs() {
  const { domain, setDomain } = useOemIntelligence();

  return (
    <>
      <div className="flex flex-wrap gap-1.5 border-b pb-2" role="tablist" aria-label="Intelligence domains">
        {OEM_DOMAINS.map((d) => (
          <button
            key={d}
            type="button"
            role="tab"
            aria-selected={domain === d}
            onClick={() => setDomain(d)}
            className={cn(
              "rounded-lg border px-3.5 py-2.5 text-[13px] font-semibold",
              domain === d
                ? "border-[hsl(var(--oem-accent))] bg-[hsl(var(--oem-accent))] text-white"
                : "border-border bg-card"
            )}
          >
            {OEM_DOMAIN_LABEL[d]}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        <b className="text-foreground">Signals in</b> {OEM_DOMAIN_SIGNALS[domain]}
      </p>
    </>
  );
}

export function OemColumns({
  main,
  side,
}: {
  main: React.ReactNode;
  side: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-6">{main}</div>
      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">{side}</div>
    </div>
  );
}

export function OemKpiRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">{children}</div>
  );
}

export function domainBreadcrumb(domain: OemDomain) {
  return OEM_DOMAIN_LABEL[domain];
}
