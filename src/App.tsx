import { lazy, Suspense } from "react";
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

// Heavy views are code-split so the phone-book loads fast on first open.
// GraphView drags in react-force-graph-2d + d3-force (~500kb).
const GraphView = lazy(() =>
  import("./views/GraphView").then((m) => ({ default: m.GraphView })),
);
const InsightsView = lazy(() =>
  import("./views/InsightsView").then((m) => ({ default: m.InsightsView })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: 1 },
  },
});

function ViewFallback() {
  return <div className="p-6 text-ink-400">Loading…</div>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthGate>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/contacts" element={<PhoneBookView />} />
              <Route
                path="/graph"
                element={
                  <Suspense fallback={<ViewFallback />}>
                    <GraphView />
                  </Suspense>
                }
              />
              <Route
                path="/insights"
                element={
                  <Suspense fallback={<ViewFallback />}>
                    <InsightsView />
                  </Suspense>
                }
              />
              <Route path="*" element={<Navigate to="/contacts" replace />} />
            </Route>
          </Routes>
        </AuthGate>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
