import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronDown, ChevronRight, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  APP_NAV_GROUPS,
  SIDEBAR_WIDTH_PX,
  type NavGroup,
  type NavItem,
} from "@/config/appNavigation";
import { useOemIntelligence } from "@/contexts/OemIntelligenceContext";
import { useAuth } from "@/contexts/AuthContext";
import { isOemRoute, parseDomainFromPath } from "@/lib/oem/engine";
import { useIsMobile } from "@/hooks/use-mobile";
import { useEffect, useState } from "react";
import { IntelligenceSettingsDialog } from "@/components/IntelligenceSettingsDialog";
import { OemMachineSelect } from "@/components/oem/OemShell";

function isNavItemActive(
  item: NavItem,
  pathname: string,
  oemDomain: ReturnType<typeof parseDomainFromPath>
): boolean {
  if (item.kind === "oem") {
    return isOemRoute(pathname) && oemDomain === item.domain;
  }
  if (pathname === item.path) return true;
  if (item.path === "/dashboard") return pathname === item.path;
  return item.path !== "/" && pathname.startsWith(`${item.path}/`);
}

function isGroupActive(
  group: NavGroup,
  pathname: string,
  oemDomain: ReturnType<typeof parseDomainFromPath>
): boolean {
  return group.items.some((item) => isNavItemActive(item, pathname, oemDomain));
}

const adminNavItems = [
  { title: "Overview", path: "/admin" },
  { title: "Tenants", path: "/admin/tenants" },
  { title: "Organizations", path: "/admin/organizations" },
  { title: "User Roles", path: "/admin/user-roles" },
  { title: "Users", path: "/admin/users" },
  { title: "User Sessions", path: "/admin/user-sessions" },
];

export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const isMobile = useIsMobile();
  const [navOpen, setNavOpen] = useState(!isMobile);
  const {
    scope,
    setScope,
    setSettingsOpen,
  } = useOemIntelligence();

  const isAdminRoute = location.pathname.startsWith("/admin");
  const oemDomain = parseDomainFromPath(location.pathname);

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(APP_NAV_GROUPS.map((g) => [g.number, true]))
  );

  useEffect(() => {
    APP_NAV_GROUPS.forEach((group) => {
      if (isGroupActive(group, location.pathname, oemDomain)) {
        setExpandedGroups((prev) =>
          prev[group.number] ? prev : { ...prev, [group.number]: true }
        );
      }
    });
  }, [location.pathname, oemDomain]);

  const toggleGroup = (number: string) => {
    setExpandedGroups((prev) => ({ ...prev, [number]: !prev[number] }));
  };

  const intelligenceScopePanel = !isAdminRoute ? (
    <div
      className="flex shrink-0 flex-col gap-2 rounded-lg border border-[hsl(var(--oem-side-line))]/80 bg-[hsl(var(--oem-side2))]/90 p-2.5"
      aria-label="Intelligence scope"
    >
      <span className="px-0.5 text-xs font-semibold text-[hsl(var(--oem-side-ink))]">
        Intelligence scope
      </span>
      <div
        className="grid grid-cols-2 gap-0.5 rounded-md bg-[hsl(var(--oem-side))] p-0.5"
        role="group"
        aria-label="Fleet or machine view"
      >
        {(["fleet", "machine"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={scope === s}
            onClick={() => setScope(s)}
            className={cn(
              "min-h-[34px] rounded-[6px] px-1.5 py-1 text-[11px] font-semibold leading-tight transition-colors",
              scope === s
                ? "bg-[hsl(var(--oem-accent))] text-white"
                : "text-[hsl(var(--oem-side-mute))] hover:text-[hsl(var(--oem-side-ink))]"
            )}
          >
            {s === "fleet" ? "Factory fleet" : "Machine view"}
          </button>
        ))}
      </div>
      {scope === "machine" ? (
        <OemMachineSelect variant="sidebar" className="gap-1.5" />
      ) : null}
    </div>
  ) : null;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navBody = (
    <>
      <div className={cn("flex flex-col gap-0.5", !navOpen && isMobile && "hidden")}>
        {isAdminRoute
          ? adminNavItems.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "rounded-lg px-2.5 py-2 text-[13px]",
                    active
                      ? "bg-[hsl(var(--oem-side3))] font-semibold text-white"
                      : "text-[hsl(var(--oem-side-ink))] hover:bg-[hsl(var(--oem-side2))] hover:text-white"
                  )}
                >
                  {item.title}
                </Link>
              );
            })
          : APP_NAV_GROUPS.map((group) => {
              const groupActive = isGroupActive(
                group,
                location.pathname,
                oemDomain
              );
              const isExpanded = expandedGroups[group.number] !== false;

              return (
                <div key={group.number} className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.number)}
                    aria-expanded={isExpanded}
                    className="flex w-full items-center gap-1.5 rounded-lg py-1 pl-0.5 pr-1 text-left"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--oem-side-mute))]" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--oem-side-mute))]" />
                    )}
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                        groupActive
                          ? "bg-amber-500 text-[#13233a]"
                          : "bg-[#24405f] text-[#e6ecf4]"
                      )}
                    >
                      {group.number}
                    </span>
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate text-xs font-semibold",
                        groupActive
                          ? "text-white"
                          : "text-[hsl(var(--oem-side-mute))]"
                      )}
                    >
                      {group.title}
                    </span>
                  </button>
                  {isExpanded
                    ? group.items.map((item) => {
                        const active = isNavItemActive(
                          item,
                          location.pathname,
                          oemDomain
                        );
                        return (
                          <Link
                            key={item.path}
                            to={item.path}
                            onClick={() => isMobile && setNavOpen(false)}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "block rounded-lg py-2 pl-5 pr-1 text-[13px]",
                              active
                                ? "bg-[hsl(var(--oem-side3))] font-semibold text-white"
                                : "text-[hsl(var(--oem-side-ink))] hover:bg-[hsl(var(--oem-side2))] hover:text-white"
                            )}
                          >
                            {item.title}
                          </Link>
                        );
                      })
                    : null}
                </div>
              );
            })}
      </div>
    </>
  );

  return (
    <>
      <aside
        className="fixed left-0 top-0 z-40 flex h-screen flex-col gap-3 overflow-hidden px-2 py-4 text-[#e6ecf4]"
        style={{
          width: SIDEBAR_WIDTH_PX,
          background: "hsl(var(--oem-side))",
        }}
        aria-label="DataPX1 navigation"
      >
        <div className="flex shrink-0 items-center gap-2.5 px-1.5">
          <div
            className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[9px] bg-[#1f3a5c] text-xs font-bold text-white"
            aria-hidden
          >
            PX1
          </div>
          <div className="min-w-0 flex-1">
            <b className="block truncate text-sm text-white">Asset Optimization</b>
            <span className="block truncate text-xs text-[hsl(var(--oem-side-mute))]">
              Decision Intelligence · Machine
            </span>
          </div>
          {isMobile ? (
            <button
              type="button"
              className="ml-auto rounded-lg bg-[hsl(var(--oem-side2))] px-3 py-2 text-xs font-semibold text-white"
              aria-expanded={navOpen}
              onClick={() => setNavOpen((o) => !o)}
            >
              Menu
            </button>
          ) : null}
        </div>

        {isAdminRoute && (
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-[hsl(var(--oem-side-ink))] hover:bg-[hsl(var(--oem-side2))]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </button>
        )}

        {intelligenceScopePanel}

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="flex flex-col gap-3 py-0.5">{navBody}</div>
        </div>

        <div
          className={cn(
            "mt-auto flex flex-col gap-0.5 border-t border-[hsl(var(--oem-side-line))] pt-2.5",
            !navOpen && isMobile && "hidden"
          )}
        >
          <Link
            to="/admin"
            aria-current={isAdminRoute ? "page" : undefined}
            className={cn(
              "rounded-lg px-2.5 py-2 text-left text-[13px]",
              isAdminRoute
                ? "bg-[hsl(var(--oem-side3))] font-semibold text-white"
                : "text-[hsl(var(--oem-side-ink))] hover:bg-[hsl(var(--oem-side2))] hover:text-white"
            )}
          >
            Administration
          </Link>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="rounded-lg px-2.5 py-2 text-left text-[13px] text-[hsl(var(--oem-side-ink))] hover:bg-[hsl(var(--oem-side2))] hover:text-white"
          >
            Intelligence settings
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] text-[hsl(var(--oem-side-ink))] hover:bg-[hsl(var(--oem-side2))] hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>
      <IntelligenceSettingsDialog />
    </>
  );
}
