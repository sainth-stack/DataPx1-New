import { useOemIntelligence } from "@/contexts/OemIntelligenceContext";
import type { FleetMachine, OemActionType } from "@/lib/oem/types";
import { OemBtn } from "./OemUi";

export function OemActionBtn({
  type,
  machine,
  label,
  text,
}: {
  type: OemActionType;
  machine: FleetMachine;
  label: string;
  text: string;
}) {
  const { addAction, isQueued } = useOemIntelligence();
  const q = isQueued(type, machine.id);
  return (
    <OemBtn
      small
      disabled={q}
      onClick={() => addAction(type, machine.id, text)}
    >
      {q ? "Queued" : label}
    </OemBtn>
  );
}

export function OemMachineLink({
  machine,
  children,
}: {
  machine: FleetMachine;
  children?: React.ReactNode;
}) {
  const { pickMachine, mid, scope } = useOemIntelligence();
  const selected = scope === "machine" && machine.id === mid;
  return (
    <button
      type="button"
      onClick={() => pickMachine(machine.id)}
      className="flex flex-col gap-0.5 bg-transparent p-0 text-left"
    >
      <b className="text-[13px] text-[hsl(var(--oem-accent-ink))]">
        {machine.id} · {machine.name}
      </b>
      <span className="text-xs text-muted-foreground">{children ?? "Open machine view"}</span>
      {selected ? <span className="sr-only">Selected</span> : null}
    </button>
  );
}

export function MachineTableRow({
  machine,
  cells,
}: {
  machine: FleetMachine;
  cells: React.ReactNode[];
}) {
  const { mid, scope } = useOemIntelligence();
  const sel = scope === "machine" && machine.id === mid;
  return (
    <tr className={sel ? "bg-[hsl(var(--oem-accent-soft))]" : undefined}>
      <td className="border-b px-2.5 py-2 align-middle">
        <OemMachineLink machine={machine} />
      </td>
      {cells.map((c, i) => (
        <td key={i} className="border-b px-2.5 py-2 align-middle text-[13px]">
          {c}
        </td>
      ))}
    </tr>
  );
}
