import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { OEM_DOMAIN_LABEL } from "@/lib/oem/constants";
import { useOemIntelligence } from "@/contexts/OemIntelligenceContext";
import type { Tone } from "@/lib/oem/types";
import type { OemKpiCard } from "@/lib/api/oemIntelligence";
import { apiTone } from "@/lib/oem/apiMappers";

const toneClass: Record<Tone, string> = {
  crit: "bg-[hsl(var(--oem-crit-soft))] text-[hsl(var(--oem-crit-ink))]",
  warn: "bg-[hsl(var(--oem-warn-soft))] text-[hsl(var(--oem-warn-ink))]",
  ok: "bg-[hsl(var(--oem-accent-soft))] text-[hsl(var(--oem-accent-ink))]",
  plain: "bg-muted text-foreground",
};

const toneText: Record<Tone, string> = {
  crit: "text-[hsl(var(--oem-crit-ink))]",
  warn: "text-[hsl(var(--oem-warn-ink))]",
  ok: "text-[hsl(var(--oem-accent-ink))]",
  plain: "text-muted-foreground",
};

export function OemChip({ children, tone = "plain" }: { children: React.ReactNode; tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",
        toneClass[tone]
      )}
    >
      {children}
    </span>
  );
}

export function OemApiKpiRow({ kpis }: { kpis: OemKpiCard[] }) {
  if (!kpis.length) return null;
  return (
    <>
      {kpis.map((k, i) => (
        <OemKpi
          key={`${k.label}-${i}`}
          label={k.label}
          value={k.value}
          sub={k.subtitle}
          tone={apiTone(k.tone)}
          small={k.small}
        />
      ))}
    </>
  );
}

export function OemKpi({
  label,
  value,
  sub,
  tone = "plain",
  small,
}: {
  label: string;
  value: string;
  sub: string;
  tone?: Tone;
  small?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-card p-4 shadow-sm">
      <span className="text-xs font-semibold text-muted-foreground">{label}</span>
      <span
        className={cn(
          "font-bold tracking-tight text-foreground",
          small ? "text-lg" : "text-[26px] leading-tight"
        )}
      >
        {value}
      </span>
      <span className={cn("text-xs font-semibold", toneText[tone])}>{sub}</span>
    </div>
  );
}

export function OemCard({
  title,
  note,
  children,
  className,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold">{title}</h2>
        {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
      </div>
      {children}
    </section>
  );
}

export function OemBtn({
  children,
  primary,
  small,
  disabled,
  onClick,
  type = "button",
}: {
  children: React.ReactNode;
  primary?: boolean;
  small?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold transition-colors",
        small && "min-h-8 px-2.5 text-xs",
        disabled && "cursor-default opacity-60",
        primary
          ? "border-[hsl(var(--oem-accent))] bg-[hsl(var(--oem-accent))] text-white"
          : "border-border bg-card hover:border-[hsl(var(--oem-accent))]"
      )}
    >
      {children}
    </button>
  );
}

export function OemInsights({
  title,
  see,
  issues,
  actions,
}: {
  title: string;
  see: string[];
  issues: string[];
  actions: string[];
}) {
  const block = (heading: string, items: string[], cls: string) => (
    <div>
      <h3 className={cn("mb-1 text-xs font-bold", cls)}>{heading}</h3>
      {items.map((s, i) => (
        <p key={i} className="mb-1.5 text-[13px]">
          {s}
        </p>
      ))}
    </div>
  );
  return (
    <OemCard title={title}>
      {block("What we see", see, "text-[hsl(var(--oem-accent-ink))]")}
      {block(
        "Issues to watch",
        issues.length ? issues : ["Nothing above threshold."],
        "text-[hsl(var(--oem-crit-ink))]"
      )}
      {block("Recommended actions", actions, "text-[hsl(var(--oem-good))]")}
    </OemCard>
  );
}

export function OemHandoff() {
  const { actions, addAction, scope, machine, domain } = useOemIntelligence();
  const open = actions.filter((a) => a.status !== "Done").length;
  const mid = scope === "machine" ? machine.id : "FLEET";

  return (
    <section className="flex flex-col gap-2.5 rounded-xl bg-[hsl(var(--oem-side))] p-4 text-[hsl(var(--oem-side-ink))]">
      <h2 className="text-[15px] font-bold text-white">Hand off to existing modules</h2>
      <p className="text-xs">
        Machine Intelligence reads from the current pipeline and writes actions back into it. {open}{" "}
        action{open === 1 ? "" : "s"} queued.
      </p>
      <button
        type="button"
        onClick={() =>
          addAction(
            "trigger",
            mid,
            `Watch ${OEM_DOMAIN_LABEL[domain]} signals for ${scope === "machine" ? machine.id : "the fleet"}`
          )
        }
        className="min-h-11 rounded-lg bg-[hsl(var(--oem-accent))] px-3 text-left text-[13px] font-semibold text-white"
      >
        Create Vector Agent trigger
      </button>
      <Link
        to="/data-modelling"
        className="block min-h-11 rounded-lg bg-[hsl(var(--oem-side3))] px-3 py-3 text-left text-[13px] font-semibold text-white"
      >
        Open in Prescriptive AI
      </Link>
      <button
        type="button"
        onClick={() =>
          addAction(
            "report",
            mid,
            `${OEM_DOMAIN_LABEL[domain]} summary for ${scope === "machine" ? machine.id : "the fleet"}`
          )
        }
        className="min-h-11 rounded-lg bg-[hsl(var(--oem-side3))] px-3 text-left text-[13px] font-semibold text-white"
      >
        Add to Reports
      </button>
    </section>
  );
}
