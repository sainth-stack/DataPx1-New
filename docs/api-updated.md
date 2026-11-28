# DataPX1 · Backend API specification  
## Machine Intelligence and intelligence scope

**Audience:** Backend engineering  
**Frontend reference:** `DataPX1-Frontend/src/lib/api/*`, `src/lib/oem/types.ts`, `src/config/appNavigation.ts`  
**Base URL:** `VITE_API_BASE_URL` (default `http://3.253.0.188:6003`)  
**Authentication:** Every `/api/*` request includes header `X-User-ID` (backend user id or session user id).

### Document status

| Area | Status |
|------|--------|
| **Connect, Trust, Understand, Act modules** | Live APIs in the frontend; scope parameters are being extended (P0). |
| **Optimize · Machine Intelligence** | UI is complete; data is **static** (`src/lib/oem/sampleFleet.ts`) and settings/actions use **localStorage**. Section 4 defines the target `/api/machine-intelligence/*` contract for P1+. |
| **Sidebar intelligence scope** | Single source of truth in the app: **Factory fleet** vs **Machine view**, plus machine dropdown. All scoped modules should follow this selection. |

**Naming and routes:** The product module is **Machine Intelligence** (nav group **Optimize · Machine Intelligence**). Frontend URLs remain **`/oem-intelligence/*`** for compatibility; new backend endpoints use **`/api/machine-intelligence/*`**.

*Version: 2026-11-17 · Aligned with DataPX1-Frontend navigation and Machine Intelligence UI.*

---

## 1. Conventions

### 1.1 Response envelope

Successful responses should use a consistent envelope:

```json
{
  "success": true,
  "message": "optional human-readable text",
  "data": { }
}
```

On failure: `success: false` with `message`. The frontend relies on `assertApiSuccess` and `extractApiMessage` in `src/lib/api/scope.ts`.

### 1.2 Intelligence scope (fleet vs machine)

The product exposes one intelligence scope control in the **left sidebar** (not duplicated on individual pages). Labels in the UI:

- **Factory fleet** — aggregate view across all machines tied to the active registry/fleet.
- **Machine view** — single-machine KPIs, charts, and comparisons; user picks the machine in the sidebar dropdown.

Two scope representations exist in the frontend today; backend should accept a **unified** shape wherever fleet or machine context matters:

| UI area | Frontend state | Typical API mapping |
|---------|----------------|---------------------|
| Sidebar (all scoped modules) | `scope: "fleet" \| "machine"`, selected `machine_id` / OEM `mid` | `scope`, `machine_id`, `twin_id`, `all_machines` |
| Analytics / KPI (`DatasetScope`) | `scope: "fleet" \| "machine"`, `all_machines`, `machine_id`, `twin_id` | Query/body via `datasetScopeParams()` |
| Vector Agents | **Dataset scope** only (`single` / `multi` / `all`) | Separate from sidebar; see §5.1 |

**Unified parameters (recommended on query string or body):**

```typescript
interface IntelligenceScopeParams {
  registry_id: number | string;   // required — active ingested dataset (Data Ingestion)
  fleet_id?: string;              // optional — Digital Twin fleet id
  scope: "fleet" | "machine";
  machine_id?: string;            // required when scope=machine (business id, e.g. M-004)
  twin_id?: string;               // Digital Twin id when different from machine_id
  all_machines?: boolean;         // true when scope=fleet
}
```

**Machine Intelligence screens (additional field):**

```typescript
interface OemPageParams extends IntelligenceScopeParams {
  domain: "overview" | "pm" | "energy" | "supply" | "ops";
}
```

**Behaviour rules**

- **`scope=fleet`** — Return aggregates, rankings, matrices, and fleet-level charts for all machines in the registry/fleet.
- **`scope=machine`** — Return data for one machine; include **`machine_id`** and **`twin_id`** when both exist.
- **Fleet comparison** — When `scope=machine`, include fleet **median** (or percentile) fields wherever the UI shows “this machine vs the fleet” (Dashboard, Machine Intelligence compare tables, Modelling context).

**Machine identity (critical for integration)**

The sidebar may show OEM-style ids (`M-002`) while the Dashboard roster and Digital Twin use **`twin_id`**, **`machine_id`**, and display names (e.g. equipment from twin creation). Every roster or snapshot response should include at minimum:

- `id` or `machine_id` — stable business id for OEM and UI labels  
- `twin_id` — Digital Twin key for telemetry and `/api/dashboard/machine`  
- `name` — human-readable label  

The frontend maps sidebar selection to roster/twin via `resolveRosterMachineId` and `resolveTwinId` (`src/hooks/useSidebarMachineScope.ts`). Backend should accept **either** id on input and resolve consistently.

---

## 2. Core data model (Machine Intelligence fleet machine)

The Optimize screens render from this shape today (static sample). Production APIs should populate the same fields from predictive maintenance, energy, ERP/MES, and analytics outputs.

```typescript
interface OemFleetMachine {
  id: string;              // business id, e.g. "M-004"
  twin_id?: string;        // Digital Twin link
  name: string;
  risk: number;            // failure risk 0–1 (if >1, frontend treats as 0–100 on CSV import)
  rul: number;             // remaining useful life, days
  mode: string;            // leading failure mode
  window: string;          // recommended service window (text)
  kw: number;              // average load, kW
  idle: number;            // idle share 0–100 (%)
  unit: string;            // energy intensity label, e.g. "1.2 kWh/sheet"
  drift: number;           // energy drift vs baseline (%)
  spare: string;           // critical spare part name
  stock: number;           // on-hand quantity
  lead: number;            // supplier lead time, days
  a: number;               // availability %
  p: number;               // performance %
  q: number;               // quality %
  loss: string;            // top OEE loss reason
}
```

### 2.1 Intelligence settings

Thresholds and cost assumptions for Machine Intelligence KPIs and tones. Persisted per user or per `registry_id` in the target design; the frontend currently stores them in localStorage until API-MI-2 is available.

```typescript
interface OemIntelligenceSettings {
  risk: number;      // critical failure risk threshold % (10–95), default 60
  oee: number;       // OEE target % (40–99), default 85
  tariff: number;    // €/kWh (0.01–2), default 0.18
  hours: number;     // production hours/day (1–24), default 16
  days: number;      // production days/year (1–365), default 250
  recover: number;   // idle energy recoverable by standby % (0–100), default 60
}
```

---

## 3. Existing APIs — scope extensions

These routes are **already called** from the frontend. Extend them with **`scope`**, **`machine_id`**, **`twin_id`**, **`all_machines`**, and optionally **`fleet_id`** so behaviour matches the sidebar.

### 3.0 Identifier conventions (datasets vs registry)

| Pattern | Used for | Example |
|---------|----------|---------|
| **`registry_id`** + **`file_name`** | Analytics KPI/ML, Modelling AI, many reports | Query params on `/api/analytics/*` |
| **`datasetId` in URL path** | Data Processing and raw preview under Trust | `/api/datasets/{datasetId}/processing/overview` |

Both refer to the **active dataset** selected in Data Ingestion. Backend should treat them as the same logical dataset where possible, or document the mapping explicitly.

---

### 3.1 Dashboard (Understand)

| Method | Path | Frontend helper |
|--------|------|-----------------|
| GET | `/api/dashboard/fleet` | `dashboardApi.getFleetDashboard` |
| GET | `/api/dashboard/machine` | `dashboardApi.getMachineDashboard` |
| GET | `/api/digital-twin/fleets` | Resolves `fleet_id` and roster for active `registry_id` |

**Fleet dashboard query (extend):**

```http
GET /api/dashboard/fleet?fleet_id=...&registry_id=...&view=fleet|machine|correlation&use_gpt_ipr=true&user_role=...
```

| Parameter | Purpose |
|-----------|---------|
| `registry_id` | Active ingested dataset |
| `fleet_id` | Digital Twin fleet |
| `use_gpt_ipr` | Frontend defaults to `true` |
| `user_role` | Optional; passed from session for IPR tailoring |

**How the frontend uses `view` today**

| Sidebar scope | Calls | `view` value |
|---------------|-------|--------------|
| **Factory fleet** | `GET /api/dashboard/fleet` only | **`correlation`** (fleet roster, OEE by machine, correlation heatmaps) |
| **Machine view** | `GET /api/dashboard/fleet` **and** `GET /api/dashboard/machine` | Fleet call uses **`machine`**; machine call uses **`twin_id`** from roster row mapped from sidebar selection |

**Machine dashboard query:**

```http
GET /api/dashboard/machine?twin_id=...&registry_id=...&fleet_id=...&use_gpt_ipr=true&user_role=...
```

**Target behaviour (P0):** When sidebar is **Machine view**, accept optional `machine_id` / `twin_id` on the fleet endpoint as well, so a single round-trip can suffice if backend prefers. When sidebar is **Factory fleet**, omit machine identifiers or set `all_machines=true`.

---

### 3.2 Dataset processing, quality, and analytics (Trust / Understand)

**Processing & quality** (path uses `datasetId` from ingestion):

| Method | Path | Scope (target) |
|--------|------|----------------|
| GET | `/api/datasets/{datasetId}/raw` | Supports `machine_id` on preview — use when sidebar is Machine view |
| GET | `/api/datasets/{datasetId}/processing/*` | **Add** `scope`, `machine_id`, `all_machines` on overview, statistical-summary, features, fleet-correlation, etc. |
| GET/POST | enrichment, raw-quality, synthetic-quality | Registry/dataset scoped; optional machine filter later |

**Analytics & Modelling** (query uses `registry_id` + `file_name`):

| Method | Path | Scope |
|--------|------|--------|
| POST | `/api/analytics/kpi/generate` | Body + query: `datasetScopeParams` |
| POST | `/api/analytics/kpi/execute` | Same |
| GET/POST | `/api/analytics/ml/*` | Same |
| GET | `/api/analytics/ai/context` | `registry_id`, `file_name`, `scope`, `all_machines`, `machine_id` |
| POST | `/api/analytics/ai/insights`, `/chat` | Same fields in body/params |

**Fleet KPI example:**

```http
POST /api/analytics/kpi/execute?registry_id=42&file_name=line_a&scope=fleet&all_machines=true
Content-Type: application/json

{ "kpi_data": { ... } }
```

**Machine KPI example:**

```http
POST /api/analytics/kpi/execute?registry_id=42&file_name=line_a&scope=machine&machine_id=TWIN-8842&twin_id=TWIN-8842
```

**Modelling tab nuance:** The sidebar drives scope for **KPI Generator** and **Prescriptive AI** (`all_machines` vs single `twin_id`). **ML workflows** (Random Forest, ARIMA, outliers) remain **single-machine** operations: in Machine view the selected machine is used; in Factory fleet the UI uses the first roster machine until the user switches to Machine view. Backend should not assume fleet-wide ML training when `scope=fleet`.

**Data Processing / DQA:** The UI does not yet pass sidebar scope to processing APIs; P0 backend support allows future machine-filtered summaries without another contract change.

---

### 3.3 Digital Twin (Connect)

| Method | Path | Role |
|--------|------|------|
| GET | `/api/digital-twin/fleets` | Fleet list, machines[], `registry_id` — machine dropdown and Dashboard |
| GET | `/api/digital-twin/machines` | Registry-scoped machine list (`digitalTwinApi.listMachines`) |
| GET | `/api/digital-twin/telemetry/latest` | Latest telemetry; basis for Machine Intelligence live signals |

**Connect modules** (Digital Twin, Data Preparation, Data Ingestion) do not use sidebar fleet/machine scope; they operate on registry, catalog, and dataset activation only.

---

### 3.4 Vector Agents and Reports (Act + Machine Intelligence handoffs)

| Method | Path | Notes |
|--------|------|--------|
| GET/POST | `/api/vector/triggers` | Machine Intelligence “Create Vector Agent trigger” handoff |
| GET/POST | `/api/reports/custom` | Machine Intelligence “Add to Reports” |
| GET | `/api/reports/asset-performance`, `agent-intelligence`, `sensor-diagnostics` | Today: `registry_id` only |

**Proposed extension for Machine Intelligence-generated reports:**

```http
GET /api/reports/asset-performance?registry_id=42&scope=fleet|machine&machine_id=M-004&domain=pm
```

Vector Agents use **dataset scope** (`single` / `multi` / `all`), not sidebar intelligence scope — unless product later unifies them.

---

## 4. New Machine Intelligence APIs

**Prefix:** `/api/machine-intelligence`  
**Status:** Not yet integrated in the frontend; replaces static fleet and localStorage when implemented.

Typical query params: `registry_id`, optional `fleet_id`, `scope`, `machine_id` when `scope=machine`, and `domain` on domain-specific routes.

---

### 4.1 Shared (registry or scope change)

#### API-MI-1 — Fleet snapshot

```http
GET /api/machine-intelligence/fleet-snapshot?registry_id=42&fleet_id=FLEET-01&scope=fleet
```

When `scope=machine`, still return the **full fleet** (for matrix and medians) and indicate the selected machine.

```json
{
  "success": true,
  "data": {
    "fleet_id": "FLEET-01",
    "registry_id": 42,
    "machine_count": 8,
    "machines": [ { /* OemFleetMachine */ } ],
    "aggregates": {
      "pm_index": 72,
      "energy_index": 68,
      "supply_index": 81,
      "ops_index": 79,
      "mean_oee": 87.2,
      "idle_share_pct": 22.4,
      "idle_cost_eur_year": 12400,
      "recoverable_eur_year": 7440
    },
    "settings_applied": { /* OemIntelligenceSettings */ }
  }
}
```

#### API-MI-2 — Intelligence settings

```http
GET /api/machine-intelligence/settings?registry_id=42
PUT /api/machine-intelligence/settings?registry_id=42
```

**PUT body:** `{ "risk", "oee", "tariff", "hours", "days", "recover" }` as in §2.1.

**Optional:** `POST .../fleet-import` / `GET .../fleet-export` — CSV columns:  
`id,name,risk,rul,mode,window,kw,idle,unit,drift,spare,stock,lead,a,p,q,loss`

---

### 4.2 Overview (`domain=overview`)

#### API-MI-OV-1 — Overview summary

```http
GET /api/machine-intelligence/overview/summary?registry_id=42&scope=fleet
GET /api/machine-intelligence/overview/summary?registry_id=42&scope=machine&machine_id=M-004
```

Fleet response includes domain indices, `top_risk_machine_id`, and `cross_domain_chain`. Machine response adds single-machine KPIs and optional `fleet_rank` fields.

#### API-MI-OV-2 — Fleet matrix and attention list

```http
GET /api/machine-intelligence/overview/matrix?registry_id=42&scope=fleet&sort=risk
```

Returns matrix rows and `attention_bars` (see prior examples in frontend static UI).

#### Optional — Insights panel

```http
GET /api/machine-intelligence/insights?registry_id=42&domain=overview&scope=fleet
```

```json
{
  "success": true,
  "data": {
    "see": ["..."],
    "issues": ["..."],
    "actions": ["..."]
  }
}
```

May be merged into `overview/summary` to limit round-trips.

---

### 4.3 Predictive Maintenance (`domain=pm`)

```http
GET /api/machine-intelligence/pm/summary?registry_id=42&scope=fleet
GET /api/machine-intelligence/pm/plan?registry_id=42&scope=fleet
```

`pm/summary` — elevated risk counts, earliest RUL, service-within-14-days, median RUL.  
`pm/plan` — timeline and `maintenance_rows` with allowed actions.

**Machine view:** same routes with `scope=machine&machine_id=...`; include `compare_vs_fleet` (metric, mine, median, gap, tone).

---

### 4.4 Energy Optimization (`domain=energy`)

```http
GET /api/machine-intelligence/energy/summary?registry_id=42&scope=fleet
GET /api/machine-intelligence/energy/profile?registry_id=42&scope=fleet&hours=16
```

`energy/profile` — `load_profile_24h` and per-machine energy rows (kW, idle %, drift, standby eligibility).

---

### 4.5 Supply Chain (`domain=supply`)

```http
GET /api/machine-intelligence/supply/summary?registry_id=42&scope=fleet
GET /api/machine-intelligence/supply/readiness?registry_id=42&scope=fleet&sort=lead_rul_gap
```

`supply/readiness` — dumbbell chart data and table rows with `expedite` / `raise_po` action flags.

---

### 4.6 Asset Operations (`domain=ops`)

```http
GET /api/machine-intelligence/ops/summary?registry_id=42&scope=fleet
GET /api/machine-intelligence/ops/losses?registry_id=42&scope=fleet
```

`ops/losses` — OEE stacks, aggregated loss reasons, breakdown table (A/P/Q/OEE, top loss).

---

### 4.7 Machine view — shared endpoints

Used in parallel with domain APIs when `scope=machine`.

#### API-MI-LIVE — Live signals

```http
GET /api/machine-intelligence/live-signals?registry_id=42&machine_id=M-004&points=40
```

May delegate to `/api/digital-twin/telemetry/latest` internally.

#### API-MI-CMP — Compare vs fleet

```http
GET /api/machine-intelligence/compare?registry_id=42&machine_id=M-004&domain=pm
```

Comparison rows and optional `domain_scores` for the machine health bars.

---

### 4.8 Action queue and Act handoffs

Replaces the frontend action queue in localStorage.

```http
POST /api/machine-intelligence/actions?registry_id=42
GET /api/machine-intelligence/actions?registry_id=42&status=Queued
PATCH /api/machine-intelligence/actions/{actionId}
```

**POST body:** `{ "type": "service|expedite|po|standby|trigger|report", "machine_id", "text", "domain" }`  
**Response:** queue id; optional `vector_job_id` or `report_id` when type is `trigger` or `report`.

---

## 5. Frontend call map (by screen)

### 5.1 Application modules (navigation groups)

Sidebar **Intelligence scope** applies to rows marked “Yes”. Other screens use registry/dataset context only.

| Nav group | Screen | Sidebar scope | Primary APIs (today → target) |
|-----------|--------|---------------|--------------------------------|
| **1 Connect** | Digital Twin | No | `/api/digital-twin/*`, catalog upload, fleets |
| | Data Preparation | No | Dataset prep routes for active registry |
| | Data Ingestion | No | Dataset activation; sets `registry_id` / `datasetId` |
| **2 Trust** | Data Processing | Planned | `/api/datasets/{datasetId}/processing/*`; add scope params (P0) |
| | Data Quality Assessment | Planned | Enrichment, raw-quality, synthetic-quality on same dataset paths |
| **3 Understand** | Dashboard | **Yes** | `GET /api/dashboard/fleet` (`view=correlation` or `machine`), `GET /api/dashboard/machine`, `GET /api/digital-twin/fleets` |
| | Data Modelling & Prescriptive AI | **Yes** | `/api/analytics/kpi/*`, `/api/analytics/ml/*`, `/api/analytics/ai/*` with `datasetScopeParams` |
| **4 Optimize** | Intelligence Overview | **Yes** | Static → §4.1 + §4.2 (P1) |
| | Predictive Maintenance | **Yes** | Static → §4.3 (P1) |
| | Energy Optimization | **Yes** | Static → §4.4 (P1) |
| | Supply Chain Optimization | **Yes** | Static → §4.5 (P1) |
| | Asset Operations | **Yes** | Static → §4.6 (P1) |
| | Intelligence settings (dialog) | Registry | Static → API-MI-2 (P1) |
| **5 Act** | Vector Agents | No (dataset scope) | `/api/vector/*` |
| | Reports | No (optional Machine Intelligence params later) | `/api/reports/*`, `/api/analytics/sync` |

**Sidebar scope change:** Refetch Dashboard and analytics with updated `scope` / `machine_id` / `twin_id`. When Machine Intelligence APIs exist, refetch `fleet-snapshot` and the active domain pair.

**Domain tab change (Optimize):** Reuse cached `fleet-snapshot`; load domain `summary` + second endpoint (`plan` | `profile` | `readiness` | `losses`).

---

### 5.2 Machine Intelligence — recommended calls on load

Aim for **three parallel requests** per tab where possible. Cache `fleet-snapshot` across tabs for the same `registry_id` + scope.

| UI screen | Scope | Recommended calls on load |
|-----------|--------|---------------------------|
| Intelligence Overview | Factory fleet | `fleet-snapshot`, `overview/summary`, `overview/matrix` |
| Intelligence Overview | Machine view | `fleet-snapshot`, `overview/summary` (includes compare **or** call `compare`), `live-signals` |
| Predictive Maintenance | Factory fleet | `pm/summary`, `pm/plan`, `insights?domain=pm` (or merge insights into summary) |
| Predictive Maintenance | Machine view | `pm/summary`, `compare`, `live-signals` |
| Energy Optimization | Factory fleet | `energy/summary`, `energy/profile`, `insights?domain=energy` |
| Energy Optimization | Machine view | `energy/summary`, `energy/profile` (`scope=machine`), `live-signals` |
| Supply Chain | Factory fleet | `supply/summary`, `supply/readiness`, `insights?domain=supply` |
| Supply Chain | Machine view | `supply/summary`, `compare`, `live-signals` |
| Asset Operations | Factory fleet | `ops/summary`, `ops/losses`, `insights?domain=ops` |
| Asset Operations | Machine view | `ops/summary`, `ops/losses` (`scope=machine`), `live-signals` |
| Intelligence settings | — | `GET` / `PUT settings`; optional fleet import/export |
| Handoff buttons | — | `POST actions` |

For **Machine view · Overview**, prefer embedding comparison metrics in `overview/summary` so the client stays within three calls without dropping live telemetry.

---

## 6. Tone and threshold logic

The UI derives `tone`: `crit | warn | ok | plain` from settings and raw values. Backend **should** return `tone` on scored fields so all clients stay consistent:

| Signal | Rule (aligned with frontend) |
|--------|------------------------------|
| Failure risk | vs `settings.risk` (%) |
| RUL | ≤14 days → crit; ≤30 → warn |
| Idle share | ≥30% → crit; ≥20% → warn |
| OEE | vs `settings.oee` |
| Supply | e.g. stock = 0 and lead ≥ RUL → expedite |

Document rules in API responses or a shared threshold appendix.

---

## 7. Implementation priority

| Phase | Deliverable |
|-------|-------------|
| **P0** | `scope`, `machine_id`, `twin_id`, `all_machines` on dashboard, analytics, and processing endpoints; stable id mapping on all rosters |
| **P1** | `fleet-snapshot`, settings GET/PUT, per-domain `summary` + second endpoint; frontend swaps off static fleet |
| **P2** | `live-signals`, `compare`, `insights`, `actions` with Vector/Reports handoff ids |
| **P3** | CSV fleet import/export, WebSocket or streaming telemetry |

**Frontend integration (P1):** Replace `SAMPLE_FLEET` and localStorage settings/actions with API-MI-1, API-MI-2, and API-MI-ACTION-* per this document.

---

## 8. Open questions

1. **Settings ownership** — Per user, per `registry_id`, or per organization?  
2. **`fleet-snapshot` freshness** — Computed on read, or materialized on `POST /api/analytics/sync`?  
3. **ERP spares** — Dedicated integration vs enriched dataset columns?  
4. **Single fleet endpoint for Dashboard** — Should `GET /api/dashboard/fleet` with `view=correlation|machine` plus `machine_id` replace the separate machine call over time?

---

*End of specification.*
