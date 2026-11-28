import type { OemDomain } from "@/lib/oem/types";

export type NavModuleKey =
  | "digital-twin"
  | "data-prep"
  | "ingestion"
  | "processing"
  | "quality"
  | "dashboard"
  | "modelling"
  | "agents"
  | "reports";

export interface NavModuleItem {
  kind: "module";
  key: NavModuleKey;
  path: string;
  title: string;
}

export interface NavOemItem {
  kind: "oem";
  domain: OemDomain;
  path: string;
  title: string;
}

export type NavItem = NavModuleItem | NavOemItem;

export interface NavGroup {
  number: string;
  title: string;
  highlight?: boolean;
  items: NavItem[];
}

export const APP_NAV_GROUPS: NavGroup[] = [
  {
    number: "1",
    title: "Connect",
    items: [
      { kind: "module", key: "digital-twin", path: "/digital-twin", title: "Digital Twin" },
      { kind: "module", key: "data-prep", path: "/data-preparation", title: "Data Preparation" },
      { kind: "module", key: "ingestion", path: "/data-ingestion", title: "Data Ingestion" },
    ],
  },
  {
    number: "2",
    title: "Trust",
    items: [
      { kind: "module", key: "processing", path: "/data-processing", title: "Data Processing" },
      { kind: "module", key: "quality", path: "/data-quality", title: "Data Quality Assessment" },
    ],
  },
  {
    number: "3",
    title: "Understand",
    items: [
      { kind: "module", key: "dashboard", path: "/dashboard", title: "Dashboard" },
      {
        kind: "module",
        key: "modelling",
        path: "/data-modelling",
        title: "Data Modelling & Prescriptive AI",
      },
    ],
  },
  {
    number: "4",
    title: "Optimize · Machine Intelligence",
    highlight: true,
    items: [
      { kind: "oem", domain: "overview", path: "/oem-intelligence", title: "Intelligence Overview" },
      {
        kind: "oem",
        domain: "pm",
        path: "/oem-intelligence/pm",
        title: "Predictive Maintenance",
      },
      {
        kind: "oem",
        domain: "energy",
        path: "/oem-intelligence/energy",
        title: "Energy Optimization",
      },
      {
        kind: "oem",
        domain: "supply",
        path: "/oem-intelligence/supply",
        title: "Supply Chain Optimization",
      },
      {
        kind: "oem",
        domain: "ops",
        path: "/oem-intelligence/ops",
        title: "Asset Operations",
      },
    ],
  },
  {
    number: "5",
    title: "Act",
    items: [
      { kind: "module", key: "agents", path: "/vector-ai", title: "Vector Agents" },
      { kind: "module", key: "reports", path: "/reports", title: "Reports" },
    ],
  },
];

export const SIDEBAR_WIDTH_PX = 264;
