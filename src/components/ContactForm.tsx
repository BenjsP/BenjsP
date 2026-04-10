import { useEffect, useState } from "react";
import type { Contact, ContactDraft, Relationship } from "../lib/types";
import { RELATIONSHIP_LABELS, RELATIONSHIP_ORDER } from "../lib/types";

const EMPTY_DRAFT: ContactDraft = {
  name: "",
  job: null,
  institution: null,
  location: null,
  job_tags: [],
  date_met: null,
  date_met_location: null,
  notes: null,
  email: null,
  phone: null,
  instagram: null,
  website: null,
  relationship: "met_once",
};

interface Props {
  open: boolean;
  initial?: Contact | null;
  onClose: () => void;
  onSave: (draft: ContactDraft) => Promise<void> | void;
  onDelete?: () => Promise<void> | void;
  saving?: boolean;
}

function contactToDraft(c: Contact): ContactDraft {
  const { id: _id, user_id: _u, created_at: _ca, updated_at: _ua, ...rest } = c;
  return rest;
}

export function ContactForm({
  open,
  initial,
  onClose,
  onSave,
  onDelete,
  saving,
}: Props) {
  const [draft, setDraft] = useState<ContactDraft>(EMPTY_DRAFT);
  const [tagsText, setTagsText] = useState("");

  useEffect(() => {
    if (!open) return;
    if (initial) {
      const d = contactToDraft(initial);
      setDraft(d);
      setTagsText(d.job_tags.join(", "));
    } else {
      setDraft(EMPTY_DRAFT);
      setTagsText("");
    }
  }, [open, initial]);

  if (!open) return null;

  const set = <K extends keyof ContactDraft>(k: K, v: ContactDraft[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalDraft: ContactDraft = {
      ...draft,
      name: draft.name.trim(),
      job_tags: tagsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    if (!finalDraft.name) return;
    await onSave(finalDraft);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-2xl bg-ink-900 border border-ink-700 rounded-t-2xl sm:rounded-2xl max-h-[92vh] overflow-y-auto"
      >
        <header className="sticky top-0 bg-ink-900/95 backdrop-blur border-b border-ink-800 px-5 py-3 flex items-center justify-between">
          <h2 className="font-semibold">
            {initial ? "Edit contact" : "New contact"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-ink-400 hover:text-ink-100 text-2xl leading-none"
            aria-label="Close"
          >
            &times;
          </button>
        </header>

        <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Name" required>
            <input
              required
              value={draft.name}
              onChange={(e) => set("name", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Relationship">
            <select
              value={draft.relationship}
              onChange={(e) =>
                set("relationship", e.target.value as Relationship)
              }
              className={inputCls}
            >
              {RELATIONSHIP_ORDER.map((r) => (
                <option key={r} value={r}>
                  {RELATIONSHIP_LABELS[r]}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Job / Title">
            <input
              value={draft.job ?? ""}
              onChange={(e) => set("job", nullish(e.target.value))}
              className={inputCls}
            />
          </Field>
          <Field label="Institution">
            <input
              value={draft.institution ?? ""}
              onChange={(e) => set("institution", nullish(e.target.value))}
              className={inputCls}
            />
          </Field>

          <Field label="Location">
            <input
              value={draft.location ?? ""}
              onChange={(e) => set("location", nullish(e.target.value))}
              className={inputCls}
            />
          </Field>
          <Field label="Job tags (comma-separated)">
            <input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="ml, hci, policy"
              className={inputCls}
            />
          </Field>

          <Field label="Date met">
            <input
              type="date"
              value={draft.date_met ?? ""}
              onChange={(e) => set("date_met", nullish(e.target.value))}
              className={inputCls}
            />
          </Field>
          <Field label="Met at (location)">
            <input
              value={draft.date_met_location ?? ""}
              onChange={(e) =>
                set("date_met_location", nullish(e.target.value))
              }
              className={inputCls}
            />
          </Field>

          <Field label="Email">
            <input
              type="email"
              value={draft.email ?? ""}
              onChange={(e) => set("email", nullish(e.target.value))}
              className={inputCls}
            />
          </Field>
          <Field label="Phone">
            <input
              type="tel"
              value={draft.phone ?? ""}
              onChange={(e) => set("phone", nullish(e.target.value))}
              className={inputCls}
            />
          </Field>

          <Field label="Instagram">
            <input
              value={draft.instagram ?? ""}
              onChange={(e) => set("instagram", nullish(e.target.value))}
              placeholder="@handle"
              className={inputCls}
            />
          </Field>
          <Field label="Website">
            <input
              type="url"
              value={draft.website ?? ""}
              onChange={(e) => set("website", nullish(e.target.value))}
              placeholder="https://…"
              className={inputCls}
            />
          </Field>

          <Field label="Notes" full>
            <textarea
              value={draft.notes ?? ""}
              onChange={(e) => set("notes", nullish(e.target.value))}
              rows={4}
              className={inputCls + " resize-y"}
            />
          </Field>
        </div>

        <footer className="sticky bottom-0 bg-ink-900/95 backdrop-blur border-t border-ink-800 px-5 py-3 flex items-center justify-between gap-2">
          <div>
            {initial && onDelete && (
              <button
                type="button"
                onClick={async () => {
                  if (confirm(`Delete ${initial.name}?`)) await onDelete();
                }}
                className="text-red-400 hover:text-red-300 text-sm"
              >
                Delete
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-sm rounded-md border border-ink-700 text-ink-300 hover:bg-ink-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !draft.name.trim()}
              className="px-4 py-2 text-sm rounded-md bg-ink-100 text-ink-900 hover:bg-white disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}

const inputCls =
  "w-full rounded-md bg-ink-800 border border-ink-700 px-3 py-2 text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none focus:ring-2 focus:ring-ink-500";

function Field({
  label,
  children,
  required,
  full,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
  full?: boolean;
}) {
  return (
    <label className={"flex flex-col gap-1 " + (full ? "sm:col-span-2" : "")}>
      <span className="text-xs uppercase tracking-wide text-ink-400">
        {label}
        {required && <span className="text-red-400"> *</span>}
      </span>
      {children}
    </label>
  );
}

function nullish(v: string): string | null {
  const t = v.trim();
  return t === "" ? null : t;
}
