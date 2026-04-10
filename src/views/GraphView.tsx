import { useEffect, useMemo, useRef, useState } from "react";
import ForceGraph2D from "react-force-graph-2d";
import type { Contact, ContactDraft } from "../lib/types";
import { RELATIONSHIP_LABELS } from "../lib/types";
import { applyFilters } from "../lib/filters";
import { useFilters } from "../hooks/useFilters";
import { useAuth } from "../hooks/useAuth";
import {
  useContacts,
  useDeleteContact,
  useUpdateContact,
} from "../hooks/useContacts";
import { FilterBar } from "../components/FilterBar";
import { ContactForm } from "../components/ContactForm";

interface GNode {
  id: string;
  name: string;
  contact: Contact;
  size: number;
  color: string;
}

interface GLink {
  source: string;
  target: string;
  attrs: Array<"institution" | "location" | "job" | "tag">;
  width: number;
  color: string;
}

// Deterministic pastel color from a string (institution name).
function hashColor(s: string | null | undefined): string {
  if (!s) return "#94a3b8"; // ink-400
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const hue = h % 360;
  return `hsl(${hue}, 55%, 65%)`;
}

const ATTR_COLOR: Record<GLink["attrs"][number], string> = {
  institution: "#60a5fa", // blue-400
  location: "#34d399", // emerald-400
  job: "#c084fc", // purple-400
  tag: "#fbbf24", // amber-400
};

const REL_SIZE: Record<Contact["relationship"], number> = {
  friend: 9,
  acquaintance: 6,
  met_once: 4,
};

const norm = (s: string | null | undefined) =>
  (s ?? "").trim().toLowerCase();

function buildGraph(contacts: Contact[]): { nodes: GNode[]; links: GLink[] } {
  const nodes: GNode[] = contacts.map((c) => ({
    id: c.id,
    name: c.name,
    contact: c,
    size: REL_SIZE[c.relationship],
    color: hashColor(c.institution),
  }));

  const links: GLink[] = [];
  for (let i = 0; i < contacts.length; i++) {
    for (let j = i + 1; j < contacts.length; j++) {
      const a = contacts[i];
      const b = contacts[j];
      const attrs: GLink["attrs"] = [];

      if (a.institution && norm(a.institution) === norm(b.institution))
        attrs.push("institution");
      if (a.location && norm(a.location) === norm(b.location))
        attrs.push("location");
      if (a.job && norm(a.job) === norm(b.job)) attrs.push("job");

      const aTags = new Set((a.job_tags ?? []).map(norm));
      const sharedTag = (b.job_tags ?? []).some(
        (t) => t && aTags.has(norm(t)),
      );
      if (sharedTag) attrs.push("tag");

      if (attrs.length > 0) {
        links.push({
          source: a.id,
          target: b.id,
          attrs,
          width: Math.min(4, 0.6 + attrs.length * 0.9),
          color: ATTR_COLOR[attrs[0]],
        });
      }
    }
  }

  return { nodes, links };
}

export function GraphView() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { data: contacts = [], isLoading } = useContacts(userId);
  const { filters } = useFilters();
  const updateM = useUpdateContact(userId);
  const deleteM = useDeleteContact(userId);
  const [editing, setEditing] = useState<Contact | null>(null);

  const filtered = useMemo(
    () => applyFilters(contacts, filters),
    [contacts, filters],
  );
  const graph = useMemo(() => buildGraph(filtered), [filtered]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ width: 800, height: 600 });

  useEffect(() => {
    if (!wrapRef.current) return;
    const el = wrapRef.current;
    const update = () =>
      setDims({ width: el.clientWidth, height: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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
    <div className="flex flex-col h-full min-h-[70vh]">
      <FilterBar contacts={contacts} />

      <div ref={wrapRef} className="flex-1 relative bg-ink-900">
        {isLoading ? (
          <p className="p-6 text-ink-400">Loading graph…</p>
        ) : filtered.length === 0 ? (
          <p className="p-10 text-center text-ink-400">
            No contacts to graph with these filters.
          </p>
        ) : (
          <ForceGraph2D
            graphData={graph}
            width={dims.width}
            height={dims.height}
            backgroundColor="#0f172a"
            nodeRelSize={4}
            nodeVal={(n: any) => (n as GNode).size}
            nodeColor={(n: any) => (n as GNode).color}
            linkColor={(l: any) => (l as GLink).color}
            linkWidth={(l: any) => (l as GLink).width}
            linkOpacity={0.55}
            cooldownTicks={120}
            onNodeClick={(n: any) => setEditing((n as GNode).contact)}
            nodeCanvasObjectMode={() => "after"}
            nodeCanvasObject={(
              node: any,
              ctx: CanvasRenderingContext2D,
              globalScale: number,
            ) => {
              const n = node as GNode & { x: number; y: number };
              const label = n.name;
              const fontSize = 11 / Math.max(globalScale, 0.8);
              ctx.font = `${fontSize}px Inter, system-ui, sans-serif`;
              ctx.textAlign = "center";
              ctx.textBaseline = "top";
              ctx.fillStyle = "#e2e8f0";
              ctx.fillText(label, n.x, n.y + n.size + 1);
            }}
          />
        )}

        <Legend />
      </div>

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

function Legend() {
  const items: Array<{ label: string; color: string }> = [
    { label: "Institution", color: ATTR_COLOR.institution },
    { label: "Location", color: ATTR_COLOR.location },
    { label: "Job", color: ATTR_COLOR.job },
    { label: "Shared tag", color: ATTR_COLOR.tag },
  ];
  return (
    <div className="absolute left-3 bottom-3 rounded-md border border-ink-700 bg-ink-900/85 backdrop-blur px-3 py-2 text-[11px] text-ink-300 space-y-1 pointer-events-none">
      <div className="uppercase tracking-wide text-ink-500">Edges</div>
      {items.map((it) => (
        <div key={it.label} className="flex items-center gap-2">
          <span
            className="inline-block w-4 h-[3px] rounded-sm"
            style={{ background: it.color }}
          />
          {it.label}
        </div>
      ))}
      <div className="uppercase tracking-wide text-ink-500 pt-1">Nodes</div>
      <div className="text-ink-400">
        Size = {RELATIONSHIP_LABELS.friend} &gt;{" "}
        {RELATIONSHIP_LABELS.acquaintance} &gt; {RELATIONSHIP_LABELS.met_once}
      </div>
      <div className="text-ink-400">Color = institution</div>
    </div>
  );
}
