import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthGate } from "./components/AuthGate";
import { Layout } from "./components/Layout";
import { PhoneBookView } from "./views/PhoneBookView";
import { GraphView } from "./views/GraphView";
import { InsightsView } from "./views/InsightsView";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: 1 },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthGate>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/contacts" element={<PhoneBookView />} />
              <Route path="/graph" element={<GraphView />} />
              <Route path="/insights" element={<InsightsView />} />
              <Route path="*" element={<Navigate to="/contacts" replace />} />
            </Route>
          </Routes>
        </AuthGate>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
