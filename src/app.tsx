import { lazy, Suspense, useEffect } from "react";
import { AppHeader } from "@features/settings/app-header.view";
import { installSfx } from "@features/settings/sfx.engine";
import { ChefView } from "@features/chef/chef-dropzone.view";
import { Home } from "@features/home/home.view";
import { usePwaUpdate } from "@shared/pwa-update.hook";
import { I18nProvider } from "@shared/i18n.context";
import { useHashRoute } from "@shared/router";

// KaTeX, Markdown and the player only load when a lesson opens.
const TableView = lazy(() => import("@features/side-panel/table.view").then((m) => ({ default: m.TableView })));

function AppShell() {
  const { route } = useHashRoute();
  const { needRefresh, applyUpdate } = usePwaUpdate();
  const applyAppUpdate = () => {
    void applyUpdate();
  };

  useEffect(() => installSfx(), []);

  return (
    <div className={`flex flex-col ${route.name === "table" ? "h-dvh" : "min-h-dvh"}`}>
      {route.name !== "table" && <AppHeader route={route} needRefresh={needRefresh} onApplyAppUpdate={applyAppUpdate} />}

      {route.name === "home" && <Home />}
      {route.name === "table" && (
        <Suspense fallback={<AppHeader route={route} needRefresh={needRefresh} onApplyAppUpdate={applyAppUpdate} />}>
          <TableView key={route.id} tableId={route.id} needRefresh={needRefresh} onApplyAppUpdate={applyAppUpdate} />
        </Suspense>
      )}
      {route.name === "chef" && <ChefView existingId={route.id} />}
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AppShell />
    </I18nProvider>
  );
}
