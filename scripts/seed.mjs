#!/usr/bin/env node
/**
 * Insert 12 sample contacts for a signed-in user so you can play with the
 * graph and insights views immediately.
 *
 * Usage:
 *   1. Set env vars (or put them in .env):
 *        SUPABASE_URL                  (your project URL)
 *        SUPABASE_SERVICE_ROLE_KEY     (from Supabase → Settings → API)
 *        SEED_USER_EMAIL               (the email you signed in with)
 *   2. Run:
 *        node scripts/seed.mjs
 *
 * This uses the service-role key, so it bypasses RLS. Only run it locally.
 * Never commit the service-role key.
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, "..", ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
  }
}

const {
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  SEED_USER_EMAIL,
} = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !SEED_USER_EMAIL) {
  console.error(
    "Missing env. Need SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SEED_USER_EMAIL.",
  );
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Find user by email. We page through auth.users — fine for small projects.
async function findUserIdByEmail(email) {
  let page = 1;
  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw error;
    const hit = data.users.find(
      (u) => (u.email ?? "").toLowerCase() === email.toLowerCase(),
    );
    if (hit) return hit.id;
    if (data.users.length < 200) return null;
    page += 1;
  }
}

const SAMPLE = [
  {
    name: "Amelia Okafor",
    job: "Assistant Professor",
    institution: "MIT",
    location: "Cambridge, MA",
    job_tags: ["ml", "nlp", "interpretability"],
    date_met: "2024-06-18",
    date_met_location: "ACL 2024, Bangkok",
    notes:
      "Runs a small lab on mechanistic interp. Said she's hiring postdocs for the 2025-26 cycle. Shares a co-author with me.",
    email: "amelia@example.edu",
    instagram: null,
    website: "https://example.edu/~aokafor",
    relationship: "acquaintance",
  },
  {
    name: "Ravi Shankar",
    job: "Assistant Professor",
    institution: "Stanford",
    location: "Stanford, CA",
    job_tags: ["hci", "accessibility", "ml"],
    date_met: "2024-10-04",
    date_met_location: "UIST 2024",
    notes: "Friendly. Offered to read a draft of my thesis intro.",
    email: "ravi@example.edu",
    relationship: "friend",
  },
  {
    name: "Jordan Lee",
    job: "Research Scientist",
    institution: "Google DeepMind",
    location: "London, UK",
    job_tags: ["ml", "rl", "safety"],
    date_met: "2024-07-22",
    date_met_location: "ICML 2024",
    notes:
      "Works on RLHF eval. Curious about my dissertation topic; good potential collaborator.",
    email: "jlee@example.com",
    relationship: "acquaintance",
  },
  {
    name: "Priya Venkat",
    job: "PhD Student",
    institution: "MIT",
    location: "Cambridge, MA",
    job_tags: ["nlp", "interpretability"],
    date_met: "2023-11-10",
    date_met_location: "EMNLP workshop",
    notes: "In Amelia's lab. Good person to cold-ping for lab vibe intel.",
    email: "priya@example.edu",
    relationship: "friend",
  },
  {
    name: "Marcus Thorne",
    job: "Associate Professor",
    institution: "NYU",
    location: "New York, NY",
    job_tags: ["policy", "ethics", "ai governance"],
    date_met: "2025-02-14",
    date_met_location: "NYU AI & Society symposium",
    notes:
      "Runs a policy-adjacent lab. Said my 'interpretability for policy audits' angle could fit.",
    email: "thorne@example.edu",
    relationship: "acquaintance",
  },
  {
    name: "Sofia Alvarez",
    job: "Assistant Professor",
    institution: "Princeton",
    location: "Princeton, NJ",
    job_tags: ["nlp", "linguistics"],
    date_met: "2024-06-20",
    date_met_location: "ACL 2024, Bangkok",
    notes: "Met briefly over coffee. Works on low-resource languages.",
    email: "salvarez@example.edu",
    relationship: "met_once",
  },
  {
    name: "Ben Hollings",
    job: "PhD Student",
    institution: "Stanford",
    location: "Stanford, CA",
    job_tags: ["hci", "design"],
    date_met: "2024-10-05",
    date_met_location: "UIST 2024",
    notes: "In Ravi's lab. Cool speculative-design work.",
    email: "ben.h@example.edu",
    relationship: "acquaintance",
  },
  {
    name: "Dr. Helen Kwok",
    job: "Research Director",
    institution: "Anthropic",
    location: "San Francisco, CA",
    job_tags: ["ml", "safety", "interpretability"],
    date_met: "2025-01-08",
    date_met_location: "SF meetup",
    notes: "Senior. Hinted at a research residency program.",
    website: "https://example.com/~hkwok",
    relationship: "met_once",
  },
  {
    name: "Noah Weiss",
    job: "Postdoc",
    institution: "NYU",
    location: "New York, NY",
    job_tags: ["policy", "ml"],
    date_met: "2025-02-14",
    date_met_location: "NYU AI & Society symposium",
    notes: "Marcus's postdoc. Going on the job market next year.",
    email: "nweiss@example.edu",
    relationship: "acquaintance",
  },
  {
    name: "Clara Dupont",
    job: "Assistant Professor",
    institution: "ETH Zurich",
    location: "Zurich, CH",
    job_tags: ["ml", "interpretability", "theory"],
    date_met: "2024-07-23",
    date_met_location: "ICML 2024",
    notes: "Pure theory but appreciates interp motivations. Invited me to visit.",
    relationship: "acquaintance",
  },
  {
    name: "Theo Park",
    job: "Program Officer",
    institution: "Open Philanthropy",
    location: "Remote",
    job_tags: ["funding", "ai safety"],
    date_met: "2024-11-01",
    date_met_location: "EA Global Boston",
    notes: "Handles ML safety grants. Worth a follow-up if thesis leans safety-adjacent.",
    email: "tpark@example.org",
    relationship: "met_once",
  },
  {
    name: "Liora Bauman",
    job: "Postdoc",
    institution: "MIT",
    location: "Cambridge, MA",
    job_tags: ["ml", "interpretability", "nlp"],
    date_met: "2023-12-02",
    date_met_location: "NeurIPS 2023",
    notes: "On the junior market this year. Shared feedback on my teaching statement.",
    email: "lbauman@example.edu",
    relationship: "friend",
  },
];

async function main() {
  console.log(`Looking up user ${SEED_USER_EMAIL}…`);
  const userId = await findUserIdByEmail(SEED_USER_EMAIL);
  if (!userId) {
    console.error(
      `No user with that email. Sign in once via the app, then re-run.`,
    );
    process.exit(2);
  }
  console.log(`Found user ${userId}. Inserting ${SAMPLE.length} contacts…`);

  const rows = SAMPLE.map((s) => ({ ...s, user_id: userId }));
  const { error } = await admin.from("contacts").insert(rows);
  if (error) {
    console.error("Insert failed:", error.message);
    process.exit(3);
  }
  console.log("Done.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
