import type { Handler } from "@netlify/functions";
import { createClient } from "@supabase/supabase-js";
import Anthropic from "@anthropic-ai/sdk";

/**
 * POST /api/insights
 *
 * Auth: `Authorization: Bearer <supabase-jwt>` — the function verifies the
 * JWT against Supabase and fetches *that user's* contacts via the service
 * role. The user's client never talks to Claude directly; the Anthropic API
 * key lives only in this function's environment.
 *
 * Privacy: contact fields are never logged. On error, only the error type is
 * emitted.
 */
export const handler: Handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !ANTHROPIC_API_KEY) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error:
          "Server not configured. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY in Netlify.",
      }),
    };
  }

  const authHeader =
    event.headers.authorization ?? event.headers.Authorization ?? "";
  const jwt = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!jwt) {
    return { statusCode: 401, body: JSON.stringify({ error: "Missing bearer token" }) };
  }

  const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Verify the JWT by asking Supabase who the user is.
  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(
    jwt,
  );
  if (userErr || !userData.user) {
    return { statusCode: 401, body: JSON.stringify({ error: "Invalid token" }) };
  }
  const userId = userData.user.id;

  // Fetch this user's contacts server-side.
  const { data: contacts, error: contactsErr } = await supabaseAdmin
    .from("contacts")
    .select(
      "name,job,institution,location,job_tags,date_met,date_met_location,notes,relationship",
    )
    .eq("user_id", userId);

  if (contactsErr) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Failed to load contacts" }),
    };
  }

  if (!contacts || contacts.length === 0) {
    return {
      statusCode: 200,
      body: JSON.stringify({
        markdown:
          "_No contacts yet — add a few in the phone-book view and try again._",
      }),
    };
  }

  const anthropic = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

  const systemPrompt = [
    "You are a career strategist for a PhD candidate heading into the academic or adjacent job market.",
    "You will receive a JSON list of the candidate's professional contacts.",
    "Each contact has: name, job, institution, location, job_tags, date_met, date_met_location, notes, relationship.",
    "relationship is one of: friend, acquaintance, met_once.",
    "",
    "Produce a concise but substantive markdown report with the following H2 sections:",
    "1. **Where you know the most people** — clusters by institution, location, field, and tags. Name specific places and counts.",
    "2. **Positions and fields that cluster** — what kinds of roles and research areas dominate, and which are thin.",
    "3. **Where you should apply** — concrete institution / program suggestions given the shape of the network; lean on strong ties (friend/acquaintance) over met_once.",
    "4. **Research directions implied by your network** — topics or collaborations that would resonate with multiple contacts.",
    "5. **Who to re-contact** — 3–6 specific names, what to ask them, and why.",
    "6. **Gaps to close** — kinds of people or fields the candidate should meet more of.",
    "",
    "Rules: be specific, use names from the data, avoid generic career advice, and keep each section tight (a few bullets each).",
  ].join("\n");

  const userPrompt =
    "Here is the network (JSON):\n\n```json\n" +
    JSON.stringify(contacts, null, 2) +
    "\n```";

  try {
    const resp = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 2048,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    });

    const markdown = resp.content
      .filter((b): b is Extract<typeof b, { type: "text" }> => b.type === "text")
      .map((b) => b.text)
      .join("\n\n");

    return {
      statusCode: 200,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ markdown, count: contacts.length }),
    };
  } catch (err) {
    // Intentionally do not log err.message — it could echo prompt content.
    console.error("[insights] Claude call failed:", (err as Error).name);
    return {
      statusCode: 502,
      body: JSON.stringify({ error: "LLM request failed" }),
    };
  }
};
