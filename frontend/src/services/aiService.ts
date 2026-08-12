// aiService.ts
// Handles all communication between the frontend and the AI/Parser backend

// ── Type Definitions ──────────────────────────────────────────────────────────

// Shape of a single message — now includes optional parsedData for rich card rendering
export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  parsedData?: ParsedQuery; // stored so AiPanel can render structured cards instead of markdown
};

// Shape of the structured JSON that comes back from /ai/parse
// Includes both v1.0 fields and optional v2.0 improvement fields
export type ParsedQuery = {
  intent: string;
  is_multi_place?: boolean;                      // v2.0 — true if query has multiple place types
  category: {
    primary: string | null;
    secondary: string[];
    confidence: number;
  };
  attributes: Array<{ name: string; weight: number }>;
  proximity_requirements?: string[];             // v2.0 — other place types needed nearby
  route_context?: {                              // v2.0 — "from X to Y" route queries
    source: string | null;
    destination: string | null;
  };
  constraints: {
    location: { type: string | null; value: string | null };
    radius_meters: number;
    price_level: string[];
    minimum_rating: number | null;
    open_now: boolean;
    business_status: string;
    time_context: { type: string | null; value: string | null };
    monetary_budget?: number | null;             // v2.0 — actual rupee budget like ₹300
  };
  ranking_preferences: string[];
  sort_order: string;
  language: string;
  user_context: {
    user_location: null;
    destination: null;
    purpose: string | null;
    group_size?: number | null;                  // v2.0 — "for two", "for 3 people"
  };
  metadata: {
    original_query: string;
    normalized_query: string;
    parser_version: string;
    confidence: number;
  };
};


// ── Main Function ─────────────────────────────────────────────────────────────

/**
 * Sends the user's raw query to the backend parser.
 * Returns the structured ParsedQuery JSON.
 *
 * Endpoint: POST http://127.0.0.1:8000/ai/parse
 * Body:     { "query": "user's text here" }
 */
export async function parseQuery(userQuery: string): Promise<ParsedQuery> {
  const response = await fetch("http://127.0.0.1:8000/ai/parse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: userQuery }),
  });

  // If the backend returned an error, throw it so AiPanel can catch it
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail ?? "Parser request failed");
  }

  const data: ParsedQuery = await response.json();
  return data;
}


// ── Helper: Format parsed result into readable text (fallback) ────────────────
// Used as the message content string. The panel renders parsedData directly as
// cards. This string is kept as a fallback for any case without structured data.
export function formatParsedResult(parsed: ParsedQuery): string {
  const lines: string[] = [];

  lines.push("✅ **Here's what I understood:**\n");

  if (parsed.category.primary) {
    const primary = parsed.category.primary.replace(/_/g, " ");
    const secondary = parsed.category.secondary.map((c) => c.replace(/_/g, " ")).join(", ");
    lines.push(`- **Looking for:** ${primary}${secondary ? ` + ${secondary}` : ""}`);
  }

  if (parsed.constraints.location.value) {
    lines.push(`- **Near:** ${parsed.constraints.location.value}`);
  }

  if (parsed.constraints.price_level.length > 0) {
    lines.push(`- **Price:** ${parsed.constraints.price_level.join(", ")}`);
  }

  if (parsed.constraints.minimum_rating) {
    lines.push(`- **Minimum rating:** ${parsed.constraints.minimum_rating}⭐`);
  }

  if (parsed.constraints.open_now) {
    lines.push(`- **Open now:** Yes`);
  }

  if (parsed.attributes.length > 0) {
    const attrs = parsed.attributes.map((a) => a.name.replace(/_/g, " ")).join(", ");
    lines.push(`- **Features:** ${attrs}`);
  }

  const confidencePct = Math.round(parsed.metadata.confidence * 100);
  lines.push(`\n_Parser confidence: ${confidencePct}%_`);
  lines.push("\n🔍 _Ready to search Google Places with this data..._");

  return lines.join("\n");
}
