import { Outlet, useLocation } from "react-router-dom";
import { AppSidebar } from "@/components/AppSidebar";
import { AppHeader } from "@/components/AppHeader";
import { VectorAIAssistant } from "@/components/VectorAIAssistant";
import { MachineScopeProvider } from "@/contexts/MachineScopeContext";
import { DatasetProvider } from "@/contexts/DatasetContext";
import { MachineCatalogProvider } from "@/contexts/MachineCatalogContext";
import { OemIntelligenceProvider } from "@/contexts/OemIntelligenceContext";
import { SIDEBAR_WIDTH_PX } from "@/config/appNavigation";
import { isOemRoute } from "@/lib/oem/engine";

function LayoutInner() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");
  const onOem = isOemRoute(location.pathname);

  return (
    <div className="flex min-h-screen w-full">
      <AppSidebar />
      <div
        className="flex flex-1 flex-col transition-all duration-200"
        style={{ marginLeft: SIDEBAR_WIDTH_PX }}
      >
        <AppHeader />
        <main className="flex-1 p-6 pb-20">
          <Outlet />
        </main>
      </div>
      {!isAdminRoute && !onOem && <VectorAIAssistant />}
    </div>
  );
}

export function AppLayout() {
  return (
    <DatasetProvider>
      <MachineCatalogProvider>
        <OemIntelligenceProvider>
          <MachineScopeProvider>
            <LayoutInner />
          </MachineScopeProvider>
        </OemIntelligenceProvider>
      </MachineCatalogProvider>
    </DatasetProvider>
  );
}
