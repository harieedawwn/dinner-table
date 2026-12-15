import { AppHeader } from "./components/AppHeader";
import { usePwaUpdate } from "./hooks/usePwaUpdate";
import { I18nProvider } from "./i18n/I18nContext";
import { ChefView } from "./pages/ChefView";
import { Home } from "./pages/Home";
import { TableView } from "./pages/TableView";
import { useHashRoute } from "./router/hashRouter";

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
