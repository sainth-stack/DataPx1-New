import { Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function LoadingStatusBanner({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div
      className="mb-6 flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5 shadow-sm"
      role="status"
      aria-live="polite"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted ring-1 ring-border">
        <Loader2 className="h-5 w-5 animate-spin text-foreground" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {subtitle ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
        ) : (
          <p className="mt-0.5 text-xs text-muted-foreground">Please wait — fetching live data…</p>
        )}
      </div>
      <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-foreground">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-muted-foreground opacity-40" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-foreground/70" />
        </span>
        Loading
      </span>
    </div>
  );
}

function PageSkeletonShell({
  title,
  subtitle,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("skeleton-page-shell pointer-events-none select-none", className)}
      aria-busy="true"
      aria-label={title}
    >
      <LoadingStatusBanner title={title} subtitle={subtitle} />
      <div className="space-y-6 rounded-xl border border-dashed border-muted-foreground/25 bg-muted/15 p-4 sm:p-5">
        {children}
      </div>
    </div>
  );
}

function SkelCard({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("rounded-xl border border-border/60 bg-card/80 p-4 shadow-sm", className)}>
      {children}
    </div>
  );
}

/** Generic centered placeholder while the datasets API resolves. */
export function PageLoadingSkeleton({ label = "Loading workspace…" }: { label?: string }) {
  return (
    <PageSkeletonShell title={label} subtitle="Connecting to your datasets">
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-6 py-8">
        <div className="flex w-full max-w-lg flex-col gap-3">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-5/6" />
          <Skeleton className="mt-4 h-32 w-full rounded-xl" />
        </div>
      </div>
    </PageSkeletonShell>
  );
}

export function SkeletonKpiGrid({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-4", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <SkelCard key={i} className="space-y-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-3 w-full max-w-[140px]" />
        </SkelCard>
      ))}
    </div>
  );
}

export function SkeletonTableBlock({ rows = 6 }: { rows?: number }) {
  return (
    <SkelCard className="space-y-0 overflow-hidden p-0">
      <div className="flex gap-3 border-b bg-muted/30 px-4 py-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-4 flex-1 max-w-[120px]" />
        ))}
      </div>
      <div className="divide-y divide-border/60">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex gap-3 bg-card/50 px-4 py-3.5">
            {Array.from({ length: 5 }).map((_, j) => (
              <Skeleton key={j} className="h-4 flex-1" />
            ))}
          </div>
        ))}
      </div>
    </SkelCard>
  );
}

export function SkeletonTabs({ count = 4 }: { count?: number }) {
  return (
    <div className="flex flex-wrap gap-2 border-b border-border/50 pb-3">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-36 rounded-lg" />
      ))}
    </div>
  );
}

/** Shown while a single tab’s report API is in flight (inside an already-loaded page). */
export function TabPanelSkeleton({ label }: { label?: string }) {
  const title = label ? `Loading ${label}…` : "Loading tab data…";
  return (
    <div className="skeleton-page-shell space-y-4 pointer-events-none" aria-busy="true">
      <LoadingStatusBanner title={title} subtitle="This may take a few seconds" />
      <SkeletonTableBlock rows={8} />
    </div>
  );
}

export function DashboardPageSkeleton() {
  return (
    <PageSkeletonShell
      title="Loading dashboard"
      subtitle="Fleet roster, KPIs, and charts from your active dataset"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <SkeletonKpiGrid count={4} />
      <Skeleton className="h-[320px] w-full rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    </PageSkeletonShell>
  );
}

export function DataProcessingPageSkeleton() {
  return (
    <PageSkeletonShell
      title="Loading data processing"
      subtitle="Overview, statistics, and feature analysis"
    >
      <Skeleton className="h-8 w-56" />
      <SkeletonKpiGrid count={3} className="md:grid-cols-3" />
      <Skeleton className="h-72 w-full rounded-xl" />
      <Skeleton className="h-96 w-full rounded-xl" />
    </PageSkeletonShell>
  );
}

export function OemIntelligencePageSkeleton() {
  return (
    <PageSkeletonShell
      title="Loading Machine Intelligence"
      subtitle="OEM Intelligence APIs — maintenance, energy, supply chain, operations"
    >
      <Skeleton className="h-10 w-full max-w-2xl rounded-lg" />
      <SkeletonTabs count={5} />
      <SkeletonKpiGrid count={4} />
      <div className="flex flex-wrap gap-6">
        <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-6">
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </div>
    </PageSkeletonShell>
  );
}

export function VectorAIPageSkeleton() {
  return (
    <PageSkeletonShell
      title="Loading Vector Agents"
      subtitle="Agents, anomalies, alerts, triggers, and performance"
    >
      <Skeleton className="h-[148px] w-full rounded-card" />
      <SkeletonKpiGrid count={5} className="grid-cols-2 lg:grid-cols-5" />
      <SkeletonTabs count={5} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
      <SkeletonTableBlock rows={6} />
    </PageSkeletonShell>
  );
}

export function ReportsPageSkeleton() {
  return (
    <PageSkeletonShell
      title="Loading Analytics & Reports"
      subtitle="Agent intelligence, asset performance, and sensor diagnostics"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <Skeleton className="h-14 w-14 shrink-0 rounded-2xl" />
          <div className="space-y-2">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Skeleton className="h-11 w-64 rounded-xl" />
          <Skeleton className="h-11 w-28 rounded-xl" />
          <Skeleton className="h-11 w-40 rounded-xl" />
        </div>
      </div>
      <Skeleton className="h-10 w-72 rounded-lg" />
      <SkeletonTabs count={4} />
      <SkeletonTableBlock rows={8} />
    </PageSkeletonShell>
  );
}

export { LoadingStatusBanner };