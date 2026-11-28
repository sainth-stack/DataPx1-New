import { useOemIntelligence } from "@/contexts/OemIntelligenceContext";
import { OemBtn, OemCard } from "./OemUi";

export function OemActionQueue() {
  const { actions, markActionDone } = useOemIntelligence();
  const open = actions.filter((a) => a.status !== "Done");

  return (
    <OemCard title="Action queue" note={open.length ? `${open.length} open` : undefined}>
      {open.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">
          No actions queued. Use the buttons in any domain to queue work for Vector Agents.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {open.slice(0, 6).map((a) => (
            <div key={a.id} className="flex flex-col gap-1 rounded-lg border p-2.5">
              <span className="text-[13px] font-semibold">{a.text}</span>
              <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-full bg-muted px-2 py-0.5 font-semibold text-foreground">
                  {a.domainLabel}
                </span>
                <span>
                  {new Date(a.at).toLocaleString([], {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <OemBtn small onClick={() => markActionDone(a.id)}>
                  Mark done
                </OemBtn>
              </span>
            </div>
          ))}
        </div>
      )}
    </OemCard>
  );
}
