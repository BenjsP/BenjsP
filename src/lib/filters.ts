import type { Contact, Filters } from "./types";

const norm = (s: string | null | undefined) =>
  (s ?? "").trim().toLowerCase();

const includesCI = (hay: string | null | undefined, needle: string) =>
  needle.trim() === "" ? true : norm(hay).includes(norm(needle));

/**
 * Pure filter function used by both PhoneBookView and GraphView so the two
 * views never drift apart.
 */
export function applyFilters(contacts: Contact[], filters: Filters): Contact[] {
  const search = norm(filters.search);
  const jobTagsWanted = filters.jobTags.map(norm);
  const relsWanted = new Set(filters.relationships);

  return contacts.filter((c) => {
    if (!includesCI(c.job, filters.job)) return false;
    if (!includesCI(c.location, filters.location)) return false;
    if (!includesCI(c.institution, filters.institution)) return false;

    if (relsWanted.size > 0 && !relsWanted.has(c.relationship)) return false;

    if (jobTagsWanted.length > 0) {
      const have = new Set(c.job_tags.map(norm));
      const hasAll = jobTagsWanted.every((t) => have.has(t));
      if (!hasAll) return false;
    }

    if (search) {
      const haystack = [
        c.name,
        c.job,
        c.institution,
        c.location,
        c.notes,
        c.date_met_location,
        ...(c.job_tags ?? []),
      ]
        .map(norm)
        .join(" \u0001 ");
      if (!haystack.includes(search)) return false;
    }

    return true;
  });
}

/** Collect unique values for a given field across contacts, for filter dropdowns. */
export function uniqueValues(
  contacts: Contact[],
  field: "job" | "location" | "institution",
): string[] {
  const set = new Set<string>();
  for (const c of contacts) {
    const v = (c[field] ?? "").trim();
    if (v) set.add(v);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function uniqueJobTags(contacts: Contact[]): string[] {
  const set = new Set<string>();
  for (const c of contacts) {
    for (const t of c.job_tags ?? []) {
      const v = t.trim();
      if (v) set.add(v);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
