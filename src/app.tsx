import { AppHeader } from "@features/settings/app-header.view";
import { ChefView } from "@features/chef/chef-dropzone.view";
import { Home } from "@features/home/home.view";
import { TableView } from "@features/side-panel/table.view";
import { usePwaUpdate } from "@shared/pwa-update.hook";
import { I18nProvider } from "@shared/i18n.context";
import { useHashRoute } from "@shared/router";

function AppShell() {
  const { route } = useHashRoute();
  const { needRefresh, applyUpdate } = usePwaUpdate();

  return (
    <div className="min-h-dvh bg-[#FAF8F5] text-[#1E1E22]">
      <AppHeader
        route={route}
        needRefresh={needRefresh}
        onApplyAppUpdate={() => {
          void applyUpdate();
        }}
      />

      {route.name === "home" && <Home />}
      {route.name === "table" && <TableView tableId={route.id} />}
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
