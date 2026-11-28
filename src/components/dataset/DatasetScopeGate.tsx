import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useDatasetScope, type DatasetScopeState } from "@/hooks/useDatasetScope";
import { PageLoadingSkeleton } from "./PageLoadingSkeleton";

export function DatasetRequiredAlert({
  feature = "this screen",
  className,
  extra,
}: {
  feature?: string;
  className?: string;
  extra?: ReactNode;
}) {
  return (
    <Alert className={className ?? "max-w-lg rounded-xl border-amber-500/30 bg-amber-500/5"}>
      <AlertCircle className="h-4 w-4 text-amber-600" />
      <AlertTitle>Dataset required</AlertTitle>
      <AlertDescription className="text-sm space-y-2">
        <p>
          Select an active dataset in{" "}
          <Link to="/data-ingestion" className="font-medium text-primary underline-offset-2 hover:underline">
            Data Ingestion
          </Link>{" "}
          before using {feature}.
        </p>
        {extra}
      </AlertDescription>
    </Alert>
  );
}

type DatasetScopeGateProps = {
  children: ReactNode;
  feature?: string;
  loadingLabel?: string;
  skeleton?: ReactNode;
  className?: string;
  /** Override default `activeRegistryId` check (e.g. Vector Agents needs any workspace dataset). */
  readyWhen?: (scope: DatasetScopeState) => boolean;
};

/**
 * Blocks page content until datasets are loaded and scope is ready — same pattern as Dashboard / Reports.
 */
export function DatasetScopeGate({
  children,
  feature = "this screen",
  loadingLabel = "Loading datasets…",
  skeleton,
  className,
  readyWhen,
}: DatasetScopeGateProps) {
  const scope = useDatasetScope();

  if (scope.phase === "loading") {
    return (
      <div className={className}>
        {skeleton ?? <PageLoadingSkeleton label={loadingLabel} />}
      </div>
    );
  }

  const ready = readyWhen ? readyWhen(scope) : scope.datasetReady;

  if (!ready) {
    return (
      <div className={`flex min-h-[50vh] items-center justify-center p-6 ${className ?? ""}`}>
        <DatasetRequiredAlert feature={feature} />
      </div>
    );
  }

  return <>{children}</>;
}