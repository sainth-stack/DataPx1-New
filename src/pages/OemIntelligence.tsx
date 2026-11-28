import { Navigate, useParams } from "react-router-dom";
import { useOemIntelligence } from "@/contexts/OemIntelligenceContext";
import { OEM_DOMAINS } from "@/lib/oem/constants";
import type { OemDomain } from "@/lib/oem/types";
import { OemFleetView } from "@/components/oem/OemFleetView";
import { OemMachineView } from "@/components/oem/OemMachineView";
import { OemVectorDrawer } from "@/components/oem/OemVectorDrawer";
import { Loader2 } from "lucide-react";
import { DatasetScopeGate } from "@/components/dataset/DatasetScopeGate";
import { OemIntelligencePageSkeleton } from "@/components/dataset/PageLoadingSkeleton";

function isDomain(v: string | undefined): v is OemDomain {
  return !!v && (OEM_DOMAINS as string[]).includes(v);
}

function OemIntelligenceContent() {
  const { scope, apiLoading, apiError, activeRegistryId, refreshApi } = useOemIntelligence();

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border bg-muted/30 px-3 py-2 text-sm">
        {apiLoading ? (
          <span className="inline-flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Syncing OEM Intelligence APIs…
          </span>
        ) : (
          <span className="text-muted-foreground">Live data · registry {activeRegistryId}</span>
        )}
        {apiError ? (
          <button
            type="button"
            className="text-[hsl(var(--oem-crit-ink))] underline-offset-2 hover:underline"
            onClick={() => void refreshApi()}
          >
            Retry ({apiError})
          </button>
        ) : (
          <button
            type="button"
            className="text-[hsl(var(--oem-accent-ink))] underline-offset-2 hover:underline"
            onClick={() => void refreshApi()}
          >
            Refresh
          </button>
        )}
      </div>
      {apiLoading && !apiError ? (
        <OemIntelligencePageSkeleton />
      ) : scope === "machine" ? (
        <OemMachineView />
      ) : (
        <OemFleetView />
      )}
      <OemVectorDrawer />
    </>
  );
}

export default function OemIntelligencePage() {
  const { domain: domainParam } = useParams<{ domain?: string }>();

  if (domainParam && !isDomain(domainParam)) {
    return <Navigate to="/oem-intelligence" replace />;
  }

  return (
    <DatasetScopeGate
      feature="Machine Intelligence"
      loadingLabel="Loading datasets…"
      skeleton={<OemIntelligencePageSkeleton />}
    >
      <OemIntelligenceContent />
    </DatasetScopeGate>
  );
}