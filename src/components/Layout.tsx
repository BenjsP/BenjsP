import { Outlet } from "react-router-dom";
import { ViewToggle } from "./ViewToggle";
import { useAuth } from "../hooks/useAuth";

export function Layout() {
  const { session, signOut } = useAuth();
  return (
    <div className="min-h-dvh flex flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-ink-800 bg-ink-900 px-4 py-3">
        <ViewToggle />
        <div className="flex items-center gap-3 text-xs text-ink-400">
          <span className="hidden sm:inline truncate max-w-[12rem]">
            {session?.user.email}
          </span>
          <button
            type="button"
            onClick={signOut}
            className="underline hover:text-ink-200"
          >
            Sign out
          </button>
        </div>
      </header>
      <div className="flex-1 min-h-0">
        <Outlet />
      </div>
    </div>
  );
}
