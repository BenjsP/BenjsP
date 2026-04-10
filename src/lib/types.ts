export type Relationship = "friend" | "acquaintance" | "met_once";

export const RELATIONSHIP_LABELS: Record<Relationship, string> = {
  friend: "Friend",
  acquaintance: "Acquaintance",
  met_once: "Met once-ish",
};

export const RELATIONSHIP_ORDER: Relationship[] = [
  "friend",
  "acquaintance",
  "met_once",
];

export interface Contact {
  id: string;
  user_id: string;
  name: string;
  job: string | null;
  institution: string | null;
  location: string | null;
  job_tags: string[];
  date_met: string | null; // ISO date, e.g. "2025-04-10"
  date_met_location: string | null;
  notes: string | null;
  email: string | null;
  phone: string | null;
  instagram: string | null;
  website: string | null;
  relationship: Relationship;
  created_at: string;
  updated_at: string;
}

// Shape of a new or edited contact before saving. `user_id` and timestamps
// are supplied by the server / client layer.
export type ContactDraft = Omit<
  Contact,
  "id" | "user_id" | "created_at" | "updated_at"
>;

export interface Filters {
  search: string;
  job: string;
  location: string;
  institution: string;
  jobTags: string[];
  relationships: Relationship[];
}

export const EMPTY_FILTERS: Filters = {
  search: "",
  job: "",
  location: "",
  institution: "",
  jobTags: [],
  relationships: [],
};
