import { NavLink, useLocation } from "react-router-dom";

const TABS: { to: string; label: string }[] = [
  { to: "/contacts", label: "Phone book" },
  { to: "/graph", label: "Graph" },
  { to: "/insights", label: "Insights" },
];

export function ViewToggle() {
  const loc = useLocation();
  // Preserve the current query string (filters) when switching views.
  const qs = loc.search;

  return (
    <nav className="flex gap-1 rounded-lg border border-ink-700 bg-ink-800 p-1">
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={{ pathname: t.to, search: qs }}
          className={({ isActive }) =>
            "px-3 py-1.5 text-sm rounded-md transition " +
            (isActive
              ? "bg-ink-100 text-ink-900"
              : "text-ink-300 hover:bg-ink-700")
          }
        >
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}
