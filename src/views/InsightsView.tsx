import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { supabase } from "../lib/supabase";

interface Result {
  markdown: string;
  count: number;
}

export function InsightsView() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const {
        data: { session: fresh },
      } = await supabase.auth.getSession();
      const token = fresh?.access_token;
      if (!token) throw new Error("Not signed in");

      const res = await fetch("/api/insights", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
      });
      const json = (await res.json()) as
        | Result
        | { error: string };
      if (!res.ok || "error" in json) {
        throw new Error(("error" in json && json.error) || `HTTP ${res.status}`);
      }
      setResult(json);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full">
      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">AI insights</h1>
          <p className="text-sm text-ink-400 mt-1">
            Claude will analyze your network and suggest where to apply, what
            to research, and who to re-contact. Your contacts are sent to the
            model only when you tap the button below, and are never logged.
          </p>
        </div>

        <button
          type="button"
          onClick={generate}
          disabled={loading}
          className="rounded-md bg-ink-100 text-ink-900 px-4 py-2 text-sm font-semibold hover:bg-white disabled:opacity-50"
        >
          {loading
            ? "Thinking…"
            : result
              ? "Regenerate insights"
              : "Generate insights"}
        </button>

        {error && (
          <div className="rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
            {error}
          </div>
        )}

        {result && (
          <article className="insights-md text-ink-200">
            <p className="text-xs text-ink-500 mb-4">
              Based on {result.count} contact{result.count === 1 ? "" : "s"}.
            </p>
            <ReactMarkdown>{result.markdown}</ReactMarkdown>
          </article>
        )}
      </main>
    </div>
  );
}

