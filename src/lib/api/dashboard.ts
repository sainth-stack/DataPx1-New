import { apiClient } from "./client";

/** GPT IPR + correlation can exceed 30s on cold cache — allow longer when GPT is on. */
const DASHBOARD_TIMEOUT_MS = 120_000;

export interface FleetDashboardParams {
  fleet_id: string;
  registry_id?: string | number;
  view?: "fleet" | "machine" | "correlation";
  use_gpt_ipr?: boolean;
  user_role?: string;
}

export interface MachineDashboardParams {
  twin_id: string;
  registry_id?: string | number;
  fleet_id?: string;
  use_gpt_ipr?: boolean;
  user_role?: string;
}

export const dashboardApi = {
  async getFleetDashboard(params: FleetDashboardParams) {
    const useGpt = params.use_gpt_ipr !== false;
    const { data } = await apiClient.get("/api/dashboard/fleet", {
      params: { ...params, use_gpt_ipr: useGpt },
      timeout: useGpt ? DASHBOARD_TIMEOUT_MS : 30_000,
    });
    return data.data;
  },

  async getMachineView(params: Omit<FleetDashboardParams, "view">) {
    return this.getFleetDashboard({ ...params, view: "machine" });
  },

  async getFleetView(params: Omit<FleetDashboardParams, "view">) {
    return this.getFleetDashboard({ ...params, view: "fleet" });
  },

  async getMachineDashboard(params: MachineDashboardParams) {
    const useGpt = params.use_gpt_ipr !== false;
    const { data } = await apiClient.get("/api/dashboard/machine", {
      params: { ...params, use_gpt_ipr: useGpt },
      timeout: useGpt ? DASHBOARD_TIMEOUT_MS : 30_000,
    });
    return data.data;
  },
};
