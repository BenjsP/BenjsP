import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import { useContacts } from "../hooks/useContacts";
import type { Contact } from "../lib/types";

interface CachedResult {
  markdown: string;
  count: number;
  generatedAt: string; // ISO
  contactsHash: string;
}

const CACHE_KEY_PREFIX = "network-tracker:insights:";

/**
 * Cheap, deterministic hash of the user's contacts so we can detect whether
 * the cached insights are still "fresh" relative to the current contact set.
 * Only fields the insights prompt actually sees are included.
 */
function hashContacts(contacts: Contact[]): string {
  const signature = contacts
    .map((c) =>
      [
        c.id,
        c.name,
        c.job ?? "",
        c.institution ?? "",
        c.location ?? "",
        (c.job_tags ?? []).slice().sort().join("|"),
        c.notes ?? "",
        c.relationship,
      ].join("\u0001"),
    )
    .sort()
    .join("\u0002");

  // 32-bit FNV-1a — no crypto needed, we just want stability.
  let h = 0x811c9dc5;
  for (let i = 0; i < signature.length; i++) {
    h ^= signature.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

function loadCache(userId: string): CachedResult | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY_PREFIX + userId);
    return raw ? (JSON.parse(raw) as CachedResult) : null;
  } catch {
    return null;
  }
}

function saveCache(userId: string, value: CachedResult) {
  try {
    localStorage.setItem(CACHE_KEY_PREFIX + userId, JSON.stringify(value));
  } catch {
    // Quota or private-mode — silently skip.
  }
}

function clearCache(userId: string) {
  try {
    localStorage.removeItem(CACHE_KEY_PREFIX + userId);
  } catch {
    /* noop */
  }
}

export function InsightsView() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { data: contacts = [] } = useContacts(userId);

  const currentHash = useMemo(() => hashContacts(contacts), [contacts]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CachedResult | null>(null);

  // Load any cached result on mount / user change.
  useEffect(() => {
    if (!userId) return;
    setResult(loadCache(userId));
  }, [userId]);

  const isStale =
    result !== null && result.contactsHash !== currentHash;

  const generate = async () => {
    if (!userId) return;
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
        | { markdown: string; count: number }
        | { error: string };
      if (!res.ok || "error" in json) {
        throw new Error(("error" in json && json.error) || `HTTP ${res.status}`);
      }

      const fresh2: CachedResult = {
        markdown: json.markdown,
        count: json.count,
        generatedAt: new Date().toISOString(),
        contactsHash: currentHash,
      };
      saveCache(userId, fresh2);
      setResult(fresh2);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    if (!userId) return;
    clearCache(userId);
    setResult(null);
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

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={generate}
            disabled={loading}
            className="rounded-md bg-ink-100 text-ink-900 px-4 py-2 text-sm font-semibold hover:bg-white disabled:opacity-50"
          >
            {loading
              ? "Thinking…"
              : result
                ? isStale
                  ? "Regenerate (contacts changed)"
                  : "Regenerate insights"
                : "Generate insights"}
          </button>
          {result && (
            <button
              type="button"
              onClick={handleClear}
              className="text-xs text-ink-400 underline hover:text-ink-200"
            >
              Clear cached result
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
            {error}
          </div>
        )}

        {result && (
          <article className="insights-md text-ink-200">
            <p className="text-xs text-ink-500 mb-4">
              Based on {result.count} contact{result.count === 1 ? "" : "s"} ·
              generated {new Date(result.generatedAt).toLocaleString()}
              {isStale && (
                <span className="ml-2 text-amber-300">
                  · out of date (contacts changed)
                </span>
              )}
            </p>
            <ReactMarkdown>{result.markdown}</ReactMarkdown>
          </article>
        )}
      </main>
    </div>
  );
}
