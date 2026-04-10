import { useMemo, useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { SortingState } from "@tanstack/react-table";
import type { Contact, ContactDraft } from "../lib/types";
import { RELATIONSHIP_LABELS } from "../lib/types";
import { applyFilters } from "../lib/filters";
import { useFilters } from "../hooks/useFilters";
import { useAuth } from "../hooks/useAuth";
import {
  useContacts,
  useCreateContact,
  useDeleteContact,
  useUpdateContact,
} from "../hooks/useContacts";
import { FilterBar } from "../components/FilterBar";
import { ContactForm } from "../components/ContactForm";
import { ContactCard } from "../components/ContactCard";

const col = createColumnHelper<Contact>();

const RELATIONSHIP_PILL: Record<Contact["relationship"], string> = {
  friend: "bg-emerald-400/20 text-emerald-200 border-emerald-400/40",
  acquaintance: "bg-sky-400/20 text-sky-200 border-sky-400/40",
  met_once: "bg-ink-500/20 text-ink-300 border-ink-500/40",
};

export function PhoneBookView() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { data: contacts = [], isLoading } = useContacts(userId);
  const { filters } = useFilters();
  const createM = useCreateContact(userId);
  const updateM = useUpdateContact(userId);
  const deleteM = useDeleteContact(userId);

  const [editing, setEditing] = useState<Contact | null>(null);
  const [creating, setCreating] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "updated_at", desc: true },
  ]);

  const filtered = useMemo(
    () => applyFilters(contacts, filters),
    [contacts, filters],
  );

  const columns = useMemo(
    () => [
      col.accessor("name", {
        header: "Name",
        cell: (info) => (
          <span className="font-medium text-ink-100">{info.getValue()}</span>
        ),
      }),
      col.accessor("relationship", {
        header: "Relation",
        cell: (info) => {
          const r = info.getValue();
          return (
            <span
              className={
                "inline-block rounded-full border px-2 py-0.5 text-xs " +
                RELATIONSHIP_PILL[r]
              }
            >
              {RELATIONSHIP_LABELS[r]}
            </span>
          );
        },
      }),
      col.accessor("job", { header: "Job" }),
      col.accessor("institution", { header: "Institution" }),
      col.accessor("location", { header: "Location" }),
      col.accessor("job_tags", {
        header: "Tags",
        cell: (info) => (
          <div className="flex flex-wrap gap-1">
            {info.getValue().map((t) => (
              <span
                key={t}
                className="rounded-full bg-amber-300/15 border border-amber-300/40 px-2 py-0.5 text-[10px] text-amber-200"
              >
                #{t}
              </span>
            ))}
          </div>
        ),
      }),
      col.accessor("date_met", { header: "Date met" }),
      col.accessor("date_met_location", { header: "Met at" }),
      col.accessor("email", {
        header: "Email",
        cell: (info) => {
          const v = info.getValue();
          return v ? (
            <a
              href={`mailto:${v}`}
              onClick={(e) => e.stopPropagation()}
              className="text-sky-300 hover:underline"
            >
              {v}
            </a>
          ) : null;
        },
      }),
      col.accessor("phone", { header: "Phone" }),
      col.accessor("instagram", { header: "Instagram" }),
      col.accessor("website", {
        header: "Website",
        cell: (info) => {
          const v = info.getValue();
          return v ? (
            <a
              href={v}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-sky-300 hover:underline"
            >
              link
            </a>
          ) : null;
        },
      }),
      col.accessor("notes", {
        header: "Notes",
        cell: (info) => (
          <span className="line-clamp-2 text-ink-300">{info.getValue()}</span>
        ),
      }),
      col.accessor("updated_at", {
        header: "Updated",
        cell: (info) =>
          info.getValue() ? new Date(info.getValue()).toLocaleDateString() : "",
      }),
    ],
    [],
  );

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const handleCreate = async (draft: ContactDraft) => {
    await createM.mutateAsync(draft);
    setCreating(false);
  };
  const handleUpdate = async (draft: ContactDraft) => {
    if (!editing) return;
    await updateM.mutateAsync({ id: editing.id, patch: draft });
    setEditing(null);
  };
  const handleDelete = async () => {
    if (!editing) return;
    await deleteM.mutateAsync(editing.id);
    setEditing(null);
  };

  return (
    <div className="flex flex-col h-full">
      <FilterBar contacts={contacts} />

      <div className="flex-1 overflow-auto">
        {isLoading ? (
          <p className="p-6 text-ink-400">Loading contacts…</p>
        ) : filtered.length === 0 ? (
          <EmptyState hasAny={contacts.length > 0} />
        ) : (
          <>
            {/* Mobile: card list. Wide screens: table. */}
            <div className="md:hidden p-4 space-y-3 pb-24">
              {table.getRowModel().rows.map((row) => (
                <ContactCard
                  key={row.id}
                  contact={row.original}
                  onClick={() => setEditing(row.original)}
                />
              ))}
            </div>
            <table className="hidden md:table w-full text-sm border-collapse">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="bg-ink-900/80 text-left">
                  {hg.headers.map((h) => (
                    <th
                      key={h.id}
                      onClick={h.column.getToggleSortingHandler()}
                      className="sticky top-0 border-b border-ink-800 px-3 py-2 font-medium text-ink-400 uppercase tracking-wide text-[11px] cursor-pointer select-none"
                    >
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      {h.column.getIsSorted() === "asc" && " ↑"}
                      {h.column.getIsSorted() === "desc" && " ↓"}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => setEditing(row.original)}
                  className="border-b border-ink-800/70 hover:bg-ink-800/50 cursor-pointer"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3 py-2 align-top">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={() => setCreating(true)}
        className="fixed right-5 bottom-5 z-20 rounded-full bg-ink-100 text-ink-900 w-14 h-14 text-3xl leading-none shadow-lg hover:bg-white"
        aria-label="Add contact"
      >
        +
      </button>

      <ContactForm
        open={creating}
        onClose={() => setCreating(false)}
        onSave={handleCreate}
        saving={createM.isPending}
      />
      <ContactForm
        open={Boolean(editing)}
        initial={editing}
        onClose={() => setEditing(null)}
        onSave={handleUpdate}
        onDelete={handleDelete}
        saving={updateM.isPending || deleteM.isPending}
      />
    </div>
  );
}

function EmptyState({ hasAny }: { hasAny: boolean }) {
  return (
    <div className="p-10 text-center text-ink-400">
      {hasAny ? (
        <p>No contacts match the current filters.</p>
      ) : (
        <p>
          No contacts yet. Tap the <span className="text-ink-100">+</span>{" "}
          button to add your first one.
        </p>
      )}
    </div>
  );
}
