import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOemIntelligence } from "@/contexts/OemIntelligenceContext";
import { DEFAULT_OEM_SETTINGS } from "@/lib/oem/constants";
import type { OemSettings } from "@/lib/oem/types";
import { OemBtn } from "./oem/OemUi";

const LIMITS: Record<keyof OemSettings, [number, number]> = {
  risk: [10, 95],
  oee: [40, 99],
  tariff: [0.01, 2],
  hours: [1, 24],
  days: [1, 365],
  recover: [0, 100],
};

const SOURCE_HINT: Record<string, string> = {
  registry_override: "saved for this registry",
  existing_resolver: "from machine schema / environment",
  not_configured: "using UI default until you save",
};

export function IntelligenceSettingsDialog() {
  const {
    settingsOpen,
    setSettingsOpen,
    settings,
    saveSettings,
    fleet,
    activeRegistryId,
    settingsLoading,
    settingsSaving,
    settingSources,
  } = useOemIntelligence();
  const [draft, setDraft] = useState<OemSettings>(settings);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (settingsOpen && !settingsSaving) setDraft(settings);
  }, [settings, settingsOpen, settingsSaving]);

  const open = settingsOpen;
  const onOpenChange = (v: boolean) => {
    setSettingsOpen(v);
    if (v) {
      setDraft(settings);
      setErr("");
    }
  };

  const setField = (k: keyof OemSettings, v: string) => {
    setDraft((d) => ({ ...d, [k]: parseFloat(v) || 0 }));
  };

  const handleSave = async () => {
    const ns = { ...DEFAULT_OEM_SETTINGS };
    for (const k of Object.keys(LIMITS) as (keyof OemSettings)[]) {
      const n = draft[k];
      if (Number.isNaN(n)) {
        setErr("Enter a number for every setting.");
        return;
      }
      const [lo, hi] = LIMITS[k];
      ns[k] = Math.min(hi, Math.max(lo, n));
    }
    if (!activeRegistryId) {
      setErr("Select a dataset before saving.");
      return;
    }
    try {
      await saveSettings(ns);
      setSettingsOpen(false);
    } catch {
      /* toast from context */
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Intelligence settings</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
          {(
            [
              ["risk", "Critical failure risk (%)", "1"],
              ["oee", "OEE target (%)", "1"],
              ["tariff", "Energy tariff (€ per kWh)", "0.01"],
              ["hours", "Production hours per day", "1"],
              ["days", "Production days per year", "1"],
              ["recover", "Idle energy recoverable by standby (%)", "5"],
            ] as const
          ).map(([key, label, step]) => {
            const src = settingSources[key];
            const srcHint = src ? SOURCE_HINT[src] : null;
            return (
            <div key={key} className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-muted-foreground" htmlFor={`s-${key}`}>
                {label}
                {srcHint ? (
                  <span className="ml-1 font-normal text-[10px] text-muted-foreground/80">
                    ({srcHint})
                  </span>
                ) : null}
              </label>
              <input
                id={`s-${key}`}
                type="number"
                step={step}
                disabled={settingsLoading || settingsSaving}
                className="min-h-[38px] rounded-lg border bg-muted/30 px-2.5 text-sm disabled:opacity-60"
                value={draft[key]}
                onChange={(e) => setField(key, e.target.value)}
              />
            </div>
            );
          })}
        </div>
        <p className="rounded-xl border bg-card p-3 text-xs text-muted-foreground">
          Values are stored per registry
          {activeRegistryId ? ` (#${activeRegistryId})` : ""} and applied to all OEM Intelligence APIs
          for this dataset. {fleet.length} machine{fleet.length === 1 ? "" : "s"} in fleet view.
          {settingsLoading ? " Loading current settings…" : null}
        </p>
        {err ? (
          <p className="text-xs text-[hsl(var(--oem-crit-ink))]" role="alert">
            {err}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <OemBtn onClick={() => setSettingsOpen(false)}>Cancel</OemBtn>
          <OemBtn primary onClick={() => void handleSave()} disabled={settingsLoading || settingsSaving}>
            {settingsSaving ? "Saving…" : "Save settings"}
          </OemBtn>
        </div>
      </DialogContent>
    </Dialog>
  );
}