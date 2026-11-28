import type { ReactNode } from "react";
import { useOemIntelligence } from "@/contexts/OemIntelligenceContext";

/** Sidebar Intelligence scope is the source of truth (see useOemIntelligence). */
export function MachineScopeProvider({ children }: { children: ReactNode }) {
  return children;
}

export function useMachineScope() {
  const { scope: oemScope, mid, setScope, setMid } = useOemIntelligence();
  return {
    scope: oemScope === "machine" ? ("single" as const) : ("fleet" as const),
    setScope: (s: "single" | "fleet") => setScope(s === "single" ? "machine" : "fleet"),
    selectedMachineId: mid,
    setSelectedMachineId: setMid,
  };
}
