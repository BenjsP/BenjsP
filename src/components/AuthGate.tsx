import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { isSupabaseConfigured } from "../lib/supabase";

interface Props {
  children: React.ReactNode;
}

export function AuthGate({ children }: Props) {
  const { session, loading, sendMagicLink } = useAuth();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    | { kind: "idle" }
    | { kind: "sending" }
    | { kind: "sent" }
    | { kind: "error"; message: string }
  >({ kind: "idle" });

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6">
        <div className="max-w-md rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm text-amber-100">
          <p className="font-semibold mb-2">Supabase not configured</p>
          <p>
            Copy <code className="font-mono">.env.example</code> to{" "}
            <code className="font-mono">.env</code> and fill in{" "}
            <code className="font-mono">VITE_SUPABASE_URL</code> and{" "}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>, then
            restart the dev server. See <code className="font-mono">README.md</code>.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center text-ink-400">
        Loading…
      </div>
    );
  }

  if (session) return <>{children}</>;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus({ kind: "sending" });
    const { error } = await sendMagicLink(email.trim());
    if (error) setStatus({ kind: "error", message: error });
    else setStatus({ kind: "sent" });
  };

  return (
    <div className="min-h-dvh flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-5">
        <div>
          <h1 className="text-2xl font-semibold">Network</h1>
          <p className="text-sm text-ink-400">
            Your private professional-contact tracker. Sign in with a magic
            link — no passwords.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md bg-ink-800 border border-ink-700 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ink-500"
          />
          <button
            type="submit"
            disabled={status.kind === "sending"}
            className="w-full rounded-md bg-ink-100 text-ink-900 px-3 py-2 text-sm font-semibold hover:bg-white disabled:opacity-50"
          >
            {status.kind === "sending" ? "Sending…" : "Send magic link"}
          </button>
        </form>
        {status.kind === "sent" && (
          <p className="text-sm text-emerald-300">
            Check your email for the sign-in link.
          </p>
        )}
        {status.kind === "error" && (
          <p className="text-sm text-red-300">{status.message}</p>
        )}
        <p className="text-xs text-ink-500">
          Your contacts stay private to your account via Supabase Row-Level
          Security.
        </p>
      </div>
    </div>
  );
}
