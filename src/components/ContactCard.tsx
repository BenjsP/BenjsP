import type { Contact } from "../lib/types";
import { RELATIONSHIP_LABELS } from "../lib/types";

const RELATIONSHIP_PILL: Record<Contact["relationship"], string> = {
  friend: "bg-emerald-400/20 text-emerald-200 border-emerald-400/40",
  acquaintance: "bg-sky-400/20 text-sky-200 border-sky-400/40",
  met_once: "bg-ink-500/20 text-ink-300 border-ink-500/40",
};

interface Props {
  contact: Contact;
  onClick: () => void;
}

export function ContactCard({ contact: c, onClick }: Props) {
  const meta: string[] = [];
  if (c.job) meta.push(c.job);
  if (c.institution) meta.push(c.institution);
  const metaLine = meta.join(" · ");

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left rounded-lg border border-ink-800 bg-ink-900/50 hover:bg-ink-800/60 p-4 space-y-2"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-ink-50 truncate">{c.name}</p>
          {metaLine && (
            <p className="text-sm text-ink-300 truncate">{metaLine}</p>
          )}
          {c.location && (
            <p className="text-xs text-ink-400 truncate">{c.location}</p>
          )}
        </div>
        <span
          className={
            "shrink-0 rounded-full border px-2 py-0.5 text-[10px] " +
            RELATIONSHIP_PILL[c.relationship]
          }
        >
          {RELATIONSHIP_LABELS[c.relationship]}
        </span>
      </div>

      {c.job_tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {c.job_tags.map((t) => (
            <span
              key={t}
              className="rounded-full bg-amber-300/15 border border-amber-300/40 px-2 py-0.5 text-[10px] text-amber-200"
            >
              #{t}
            </span>
          ))}
        </div>
      )}

      {c.notes && (
        <p className="text-xs text-ink-400 line-clamp-2">{c.notes}</p>
      )}

      {(c.date_met || c.date_met_location) && (
        <p className="text-[11px] text-ink-500">
          Met
          {c.date_met && ` ${c.date_met}`}
          {c.date_met_location && ` at ${c.date_met_location}`}
        </p>
      )}
    </button>
  );
}
