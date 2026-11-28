/**
 * Prevents /api/datasets/{id}/refresh from firing on every component mount.
 * One call per dataset per browser session.
 */
const SESSION_KEY = "datapx1.refreshedDatasets";

function getRefreshed(): Set<string> {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) return new Set(JSON.parse(raw) as string[]);
  } catch {
    /* ignore */
  }
  return new Set();
}

function saveRefreshed(set: Set<string>) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify([...set]));
  } catch {
    /* ignore */
  }
}

export function markDatasetRefreshed(datasetId: string) {
  const set = getRefreshed();
  set.add(datasetId);
  saveRefreshed(set);
}

export function hasDatasetBeenRefreshed(datasetId: string): boolean {
  return getRefreshed().has(datasetId);
}

export function clearRefreshGate() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}
