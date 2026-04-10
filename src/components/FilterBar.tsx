import type { Contact, Relationship } from "../lib/types";
import { RELATIONSHIP_LABELS, RELATIONSHIP_ORDER } from "../lib/types";
import { uniqueJobTags, uniqueValues } from "../lib/filters";
import { useFilters } from "../hooks/useFilters";

interface Props {
  contacts: Contact[];
}

export function FilterBar({ contacts }: Props) {
  const { filters, setFilters, clearFilters } = useFilters();

  const jobs = uniqueValues(contacts, "job");
  const locations = uniqueValues(contacts, "location");
  const institutions = uniqueValues(contacts, "institution");
  const tags = uniqueJobTags(contacts);

  const toggleTag = (t: string) => {
    const has = filters.jobTags.includes(t);
    setFilters({
      jobTags: has
        ? filters.jobTags.filter((x) => x !== t)
        : [...filters.jobTags, t],
    });
  };

  const toggleRel = (r: Relationship) => {
    const has = filters.relationships.includes(r);
    setFilters({
      relationships: has
        ? filters.relationships.filter((x) => x !== r)
        : [...filters.relationships, r],
    });
  };

  const anyActive =
    filters.search ||
    filters.job ||
    filters.location ||
    filters.institution ||
    filters.jobTags.length > 0 ||
    filters.relationships.length > 0;

  return (
    <div className="sticky top-0 z-10 border-b border-ink-800 bg-ink-900/95 backdrop-blur px-4 py-3 space-y-3">
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          placeholder="Search name, notes, tags…"
          value={filters.search}
          onChange={(e) => setFilters({ search: e.target.value })}
          className="flex-1 min-w-[180px] rounded-md bg-ink-800 border border-ink-700 px-3 py-2 text-sm placeholder:text-ink-500 focus:outline-none focus:ring-2 focus:ring-ink-500"
        />
        <SelectWithOptions
          label="Job"
          value={filters.job}
          options={jobs}
          onChange={(v) => setFilters({ job: v })}
        />
        <SelectWithOptions
          label="Location"
          value={filters.location}
          options={locations}
          onChange={(v) => setFilters({ location: v })}
        />
        <SelectWithOptions
          label="Institution"
          value={filters.institution}
          options={institutions}
          onChange={(v) => setFilters({ institution: v })}
        />
        {anyActive && (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-md border border-ink-700 px-3 py-2 text-sm text-ink-300 hover:bg-ink-800"
          >
            Clear
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {RELATIONSHIP_ORDER.map((r) => {
          const active = filters.relationships.includes(r);
          return (
            <button
              key={r}
              type="button"
              onClick={() => toggleRel(r)}
              className={
                "rounded-full px-3 py-1 text-xs border transition " +
                (active
                  ? "bg-ink-100 text-ink-900 border-ink-100"
                  : "bg-ink-800 text-ink-300 border-ink-700 hover:border-ink-500")
              }
            >
              {RELATIONSHIP_LABELS[r]}
            </button>
          );
        })}

        {tags.length > 0 && (
          <span className="mx-1 self-center text-ink-600">·</span>
        )}
        {tags.map((t) => {
          const active = filters.jobTags.includes(t);
          return (
            <button
              key={t}
              type="button"
              onClick={() => toggleTag(t)}
              className={
                "rounded-full px-3 py-1 text-xs border transition " +
                (active
                  ? "bg-amber-300 text-ink-900 border-amber-300"
                  : "bg-ink-800 text-ink-300 border-ink-700 hover:border-ink-500")
              }
            >
              #{t}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SelectWithOptions({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-md bg-ink-800 border border-ink-700 px-3 py-2 text-sm text-ink-100 focus:outline-none focus:ring-2 focus:ring-ink-500"
    >
      <option value="">{label}: any</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}
