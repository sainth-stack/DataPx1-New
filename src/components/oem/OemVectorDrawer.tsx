import { useEffect, useMemo, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useOemIntelligence } from "@/contexts/OemIntelligenceContext";
import { aggregateFleet, oee, pct, supplyStatus } from "@/lib/oem/engine";
import { OEM_DOMAIN_LABEL } from "@/lib/oem/constants";
import type { OemDomain } from "@/lib/oem/types";
import { OemBtn } from "./OemUi";
import { Textarea } from "@/components/ui/textarea";

function buildContext(
  scope: "fleet" | "machine",
  domain: OemDomain,
  machineId: string | null,
  fleet: ReturnType<typeof useOemIntelligence>["fleet"],
  settings: ReturnType<typeof useOemIntelligence>["settings"],
  actions: ReturnType<typeof useOemIntelligence>["actions"]
) {
  const A = aggregateFleet(fleet, settings, actions);
  return {
    view: {
      scope,
      domain: OEM_DOMAIN_LABEL[domain],
      machine: machineId,
    },
    fleetByRisk: A.byRisk,
    fleet: A.byRisk.map((x) => ({
      id: x.id,
      name: x.name,
      failureRisk: x.risk,
      spareStatus: supplyStatus(x, actions).label,
    })),
    totals: {
      idleSharePct: A.idleShare,
      idleCostEurYear: Math.round(A.idleCost),
      recoverableEurYear: Math.round(A.recoverable),
      meanOee: A.meanOee,
    },
    machine: machineId
      ? (() => {
          const x = fleet.find((m) => m.id === machineId)!;
          return {
            id: x.id,
            name: x.name,
            failureRisk: x.risk,
            rulDays: x.rul,
            failureMode: x.mode,
            oee: oee(x),
          };
        })()
      : null,
  };
}

function answerQuestion(
  q: string,
  ctx: ReturnType<typeof buildContext>
): string {
  const lower = q.toLowerCase();
  const top = ctx.fleetByRisk[0];
  if (lower.includes("fix first") || lower.includes("which machine")) {
    return `${top.id} ${top.name} has the highest failure risk at ${pct(top.risk)} with ${top.rul} days of remaining life. Address ${top.spare} and schedule service in the ${top.window.toLowerCase()}.`;
  }
  if (lower.includes("energy") || lower.includes("save")) {
    return `Idle load is ${ctx.totals.idleSharePct}% of connected capacity, costing about €${ctx.totals.idleCostEurYear} per year. Standby on high-idle machines could recover roughly €${ctx.totals.recoverableEurYear}.`;
  }
  if (lower.includes("spare")) {
    const bad = ctx.fleet.filter((x) => x.spareStatus !== "Covered");
    if (!bad.length) {
      return "All critical spares are covered against remaining useful life at current lead times.";
    }
    return bad
      .slice(0, 3)
      .map((x) => `${x.id}: ${x.spareStatus}.`)
      .join(" ");
  }
  if (ctx.machine) {
    const m = ctx.machine;
    return `${m.id} ${m.name}: failure risk ${pct(m.failureRisk)}, ${m.rulDays} days remaining, OEE ${m.oee.toFixed(1)}%. Leading mode: ${m.failureMode}.`;
  }
  return `Viewing ${ctx.view.domain} for the ${ctx.view.scope}. Fleet mean OEE is ${ctx.totals.meanOee}%. Ask about a specific machine, energy, or spares.`;
}

export function OemVectorDrawer() {
  const { scope, domain, machine, fleet, settings, actions } = useOemIntelligence();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<{ role: "u" | "a"; text: string }[]>([]);

  useEffect(() => {
    if (open && msgs.length === 0) {
      setMsgs([
        {
          role: "a",
          text: "Ask about the fleet or a machine. I use the four domains, current settings and the action queue.",
        },
      ]);
    }
  }, [open, msgs.length]);

  const sugs = useMemo(
    () =>
      scope === "machine"
        ? [
            `Why is ${machine.id} at risk?`,
            `What should we do first on ${machine.id}?`,
            `Compare ${machine.id} with the fleet`,
          ]
        : [
            "Which machine should we fix first?",
            "Where can we save the most energy?",
            "Which spares are at risk?",
          ],
    [scope, machine.id]
  );

  const ask = (text: string) => {
    const q = text.trim();
    if (!q) return;
    const ctx = buildContext(
      scope,
      domain,
      scope === "machine" ? machine.id : null,
      fleet,
      settings,
      actions
    );
    const a = answerQuestion(q, ctx);
    setMsgs((m) => [...m, { role: "u", text: q }, { role: "a", text: a }]);
    setInput("");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-20 min-h-11 rounded-full bg-[hsl(var(--oem-side))] px-4 py-3 text-[13px] font-bold text-white shadow-lg"
      >
        Vector AI
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-md">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>Vector AI · Machine Intelligence</SheetTitle>
          </SheetHeader>
          <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 py-3">
            {msgs.map((m, i) => (
              <div
                key={i}
                className={
                  m.role === "u"
                    ? "ml-auto max-w-[92%] whitespace-pre-wrap rounded-lg bg-[hsl(var(--oem-accent))] px-3 py-2 text-[13px] text-white"
                    : "mr-auto max-w-[92%] whitespace-pre-wrap rounded-lg bg-muted px-3 py-2 text-[13px]"
                }
              >
                {m.text}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5 px-4 pb-2">
            {sugs.map((t) => (
              <button
                key={t}
                type="button"
                className="rounded-full border px-2.5 py-1 text-xs"
                onClick={() => ask(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2 border-t p-3"
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about this fleet or machine"
              rows={1}
              className="min-h-[44px] resize-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  ask(input);
                }
              }}
            />
            <OemBtn primary type="submit">
              Send
            </OemBtn>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
