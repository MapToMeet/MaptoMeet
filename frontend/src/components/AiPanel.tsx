// AiPanel.tsx — Premium Recommendation Side Panel
// Pure UI/UX refactor. All state, hooks, handlers, and logic are 100% preserved.
// Only the visual markup and layout have changed.

import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  ArrowRight, Banknote, Building2, Bus, ChevronRight,
  Clock, Coffee, Compass, Dumbbell, Fuel, Landmark,
  MapPin, Pill, Search, Send, Sparkles, Star,
  Stethoscope, Tag, Train, TreePine, UtensilsCrossed,
  Users, X, Zap,
} from "lucide-react";
import {
  formatParsedResult,
  parseQuery,
  type ChatMessage,
  type ParsedQuery,
} from "../services/aiService";

// ── Category metadata: icon + accent color + display label ───────────────────
// Maps each category name from the parser to a visual representation.
const CATEGORY_META: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  CAFE:               { icon: Coffee,          color: "text-amber-400",   label: "Cafe" },
  RESTAURANT:         { icon: UtensilsCrossed, color: "text-orange-400",  label: "Restaurant" },
  FAST_FOOD:          { icon: UtensilsCrossed, color: "text-yellow-400",  label: "Fast Food" },
  BAKERY:             { icon: Coffee,          color: "text-amber-300",   label: "Bakery" },
  HOTEL:              { icon: Building2,       color: "text-blue-400",    label: "Hotel" },
  HOSPITAL:           { icon: Stethoscope,     color: "text-red-400",     label: "Hospital" },
  PHARMACY:           { icon: Pill,            color: "text-green-400",   label: "Pharmacy" },
  ATM:                { icon: Banknote,        color: "text-green-300",   label: "ATM" },
  BANK:               { icon: Banknote,        color: "text-blue-300",    label: "Bank" },
  PETROL_PUMP:        { icon: Fuel,            color: "text-yellow-300",  label: "Petrol Pump" },
  PARK:               { icon: TreePine,        color: "text-emerald-400", label: "Park" },
  GYM:                { icon: Dumbbell,        color: "text-purple-400",  label: "Gym" },
  MALL:               { icon: Building2,       color: "text-pink-400",    label: "Mall" },
  SUPERMARKET:        { icon: Building2,       color: "text-lime-400",    label: "Supermarket" },
  MUSEUM:             { icon: Landmark,        color: "text-violet-300",  label: "Museum" },
  AIRPORT:            { icon: Compass,         color: "text-sky-400",     label: "Airport" },
  RAILWAY_STATION:    { icon: Train,           color: "text-slate-400",   label: "Railway Station" },
  BUS_STAND:          { icon: Bus,             color: "text-slate-300",   label: "Bus Stand" },
  TOURIST_ATTRACTION: { icon: Compass,         color: "text-cyan-400",    label: "Tourist Spot" },
  NATURE_SPOT:        { icon: TreePine,        color: "text-green-300",   label: "Nature Spot" },
  COWORKING_SPACE:    { icon: Building2,       color: "text-violet-400",  label: "Coworking Space" },
  TEMPLE:             { icon: Landmark,        color: "text-orange-300",  label: "Temple" },
  MOSQUE:             { icon: Landmark,        color: "text-teal-400",    label: "Mosque" },
  CHURCH:             { icon: Landmark,        color: "text-blue-200",    label: "Church" },
};

// ── Skeleton loading card ─────────────────────────────────────────────────────
// Shows a shimmer placeholder while waiting for the parser response.
function SkeletonCard() {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4 space-y-3">
      <div className="flex items-center gap-2.5">
        <div className="h-6 w-6 rounded-lg bg-white/10 animate-pulse" />
        <div className="h-3.5 w-40 rounded bg-white/10 animate-pulse" />
        <div className="ml-auto h-5 w-12 rounded-full bg-white/[0.07] animate-pulse" />
      </div>
      <div className="space-y-2.5 pt-1">
        {([75, 60, 45] as const).map((w, i) => (
          <div
            key={i}
            className="h-3 rounded bg-white/[0.06] animate-pulse"
            style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }}
          />
        ))}
      </div>
      <div className="flex gap-2 pt-1">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-6 w-16 rounded-full bg-white/[0.05] animate-pulse"
            style={{ animationDelay: `${i * 80}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

// ── Example prompts for the empty state ──────────────────────────────────────
const EXAMPLE_PROMPTS = [
  "Budget cafes near Vijay Nagar open now",
  "Hospital near me with pharmacy nearby",
  "Quiet coworking space with free WiFi",
  "Best charming nature spot within 30 km of Indore",
];

// ── Empty state ───────────────────────────────────────────────────────────────
// Shown before the user sends any query. Includes clickable example prompts.
function EmptyState({ onPromptClick }: { onPromptClick: (p: string) => void }) {
  return (
    <div className="flex flex-col items-center px-5 py-8 text-center">
      {/* Glowing icon */}
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/15 to-indigo-500/15 ring-1 ring-violet-500/20">
        <Sparkles className="h-8 w-8 text-violet-400" />
      </div>

      <h3 className="text-[15px] font-semibold text-white/75">
        Ask anything about this area
      </h3>
      <p className="mt-1.5 max-w-[220px] text-[13px] leading-relaxed text-white/30">
        Discover places, routes, and smart recommendations using natural language.
      </p>

      {/* Divider */}
      <div className="my-6 h-px w-full bg-white/[0.06]" />

      {/* Example prompts */}
      <p className="mb-3 w-full text-left text-[11px] font-semibold uppercase tracking-widest text-white/20">
        Try these
      </p>
      <div className="w-full space-y-2">
        {EXAMPLE_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onPromptClick(prompt)}
            className="group flex w-full items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-left transition-all duration-150 hover:border-violet-500/25 hover:bg-violet-500/[0.06]"
          >
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-violet-400/40 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-violet-400/70" />
            <span className="text-[13px] text-white/45 transition-colors duration-150 group-hover:text-white/70">
              {prompt}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Understanding Card ────────────────────────────────────────────────────────
// Renders the parsed query result as a structured information card.
// Replaces the old chat bubble for AI responses.
function UnderstandingCard({ parsed }: { parsed: ParsedQuery }) {
  const catMeta = parsed.category.primary ? CATEGORY_META[parsed.category.primary] : null;
  const CatIcon = catMeta?.icon ?? Sparkles;
  const confidencePct = Math.round(parsed.metadata.confidence * 100);

  // Decide confidence badge color
  const confColor =
    confidencePct >= 85 ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" :
    confidencePct >= 65 ? "text-amber-400 bg-amber-500/10 border-amber-500/20" :
                          "text-red-400 bg-red-500/10 border-red-500/20";

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.03]">

      {/* Card header row */}
      <div className="flex items-center gap-2.5 border-b border-white/[0.06] bg-white/[0.02] px-4 py-3">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-violet-500/20">
          <Sparkles className="h-3.5 w-3.5 text-violet-400" />
        </div>
        <span className="text-[13px] font-semibold text-white/70">Query Understanding</span>

        {/* Confidence badge */}
        <div className={`ml-auto flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${confColor}`}>
          {confidencePct}%
        </div>
      </div>

      {/* Card rows — one row per extracted field */}
      <div className="divide-y divide-white/[0.04]">

        {/* Category */}
        {parsed.category.primary && (
          <div className="flex items-start gap-3 px-4 py-3">
            <CatIcon className={`mt-0.5 h-4 w-4 shrink-0 ${catMeta?.color ?? "text-violet-400"}`} />
            <span className="w-[72px] shrink-0 pt-0.5 text-[11px] text-white/35">Looking for</span>
            <div className="flex flex-wrap gap-1.5">
              {/* Primary category badge */}
              <span className="rounded-full border border-white/10 bg-white/[0.07] px-2.5 py-0.5 text-[12px] font-medium text-white/75">
                {catMeta?.label ?? parsed.category.primary.replace(/_/g, " ")}
              </span>
              {/* Secondary category badges */}
              {parsed.category.secondary.map((s) => {
                const sm = CATEGORY_META[s];
                return (
                  <span key={s} className="rounded-full border border-white/[0.06] bg-white/[0.03] px-2.5 py-0.5 text-[12px] text-white/40">
                    {sm?.label ?? s.replace(/_/g, " ")}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Location */}
        {parsed.constraints.location.value && (
          <div className="flex items-center gap-3 px-4 py-3">
            <MapPin className="h-4 w-4 shrink-0 text-blue-400" />
            <span className="w-[72px] shrink-0 text-[11px] text-white/35">Location</span>
            <span className="text-[13px] text-white/75">{parsed.constraints.location.value}</span>
            <span className="ml-auto text-[11px] text-white/25">
              {(parsed.constraints.radius_meters / 1000).toFixed(0)} km
            </span>
          </div>
        )}

        {/* Price level */}
        {parsed.constraints.price_level.length > 0 && (
          <div className="flex items-center gap-3 px-4 py-3">
            <Tag className="h-4 w-4 shrink-0 text-emerald-400" />
            <span className="w-[72px] shrink-0 text-[11px] text-white/35">Price</span>
            <div className="flex gap-1.5">
              {parsed.constraints.price_level.map((p) => (
                <span key={p} className="rounded-full border border-emerald-500/25 bg-emerald-500/[0.08] px-2.5 py-0.5 text-[12px] font-medium text-emerald-400">
                  {p}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Monetary budget (v2.0) */}
        {parsed.constraints.monetary_budget != null && (
          <div className="flex items-center gap-3 px-4 py-3">
            <Banknote className="h-4 w-4 shrink-0 text-green-400" />
            <span className="w-[72px] shrink-0 text-[11px] text-white/35">Budget</span>
            <span className="text-[13px] text-white/75">₹{parsed.constraints.monetary_budget}</span>
          </div>
        )}

        {/* Minimum rating */}
        {parsed.constraints.minimum_rating != null && (
          <div className="flex items-center gap-3 px-4 py-3">
            <Star className="h-4 w-4 shrink-0 text-yellow-400" />
            <span className="w-[72px] shrink-0 text-[11px] text-white/35">Min. rating</span>
            <span className="text-[13px] text-white/75">{parsed.constraints.minimum_rating}★ and above</span>
          </div>
        )}

        {/* Open now */}
        {parsed.constraints.open_now && (
          <div className="flex items-center gap-3 px-4 py-3">
            <Clock className="h-4 w-4 shrink-0 text-green-400" />
            <span className="w-[72px] shrink-0 text-[11px] text-white/35">Status</span>
            <span className="flex items-center gap-2 text-[13px] text-green-400">
              <span className="h-2 w-2 rounded-full bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.6)] animate-pulse" />
              Open Now
            </span>
          </div>
        )}

        {/* Group size (v2.0) */}
        {parsed.user_context.group_size != null && (
          <div className="flex items-center gap-3 px-4 py-3">
            <Users className="h-4 w-4 shrink-0 text-blue-400" />
            <span className="w-[72px] shrink-0 text-[11px] text-white/35">Group</span>
            <span className="text-[13px] text-white/75">{parsed.user_context.group_size} people</span>
          </div>
        )}

        {/* Attributes / features */}
        {parsed.attributes.length > 0 && (
          <div className="flex items-start gap-3 px-4 py-3">
            <Zap className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
            <span className="w-[72px] shrink-0 pt-0.5 text-[11px] text-white/35">Features</span>
            <div className="flex flex-wrap gap-1.5">
              {parsed.attributes.map((a) => (
                <span key={a.name} className="rounded-full border border-violet-500/20 bg-violet-500/[0.07] px-2.5 py-0.5 text-[12px] text-violet-300/75">
                  {a.name.replace(/_/g, " ")}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Route context (v2.0) */}
        {parsed.route_context?.source && (
          <div className="flex items-center gap-3 px-4 py-3">
            <ArrowRight className="h-4 w-4 shrink-0 text-cyan-400" />
            <span className="w-[72px] shrink-0 text-[11px] text-white/35">Route</span>
            <span className="flex items-center gap-2 text-[13px] text-white/65">
              <span className="max-w-[80px] truncate">{parsed.route_context.source}</span>
              <ArrowRight className="h-3 w-3 shrink-0 text-white/25" />
              <span className="max-w-[80px] truncate">{parsed.route_context.destination}</span>
            </span>
          </div>
        )}

        {/* Proximity requirements (v2.0) */}
        {parsed.proximity_requirements && parsed.proximity_requirements.length > 0 && (
          <div className="flex items-start gap-3 px-4 py-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-pink-400" />
            <span className="w-[72px] shrink-0 pt-0.5 text-[11px] text-white/35">Also nearby</span>
            <div className="flex flex-wrap gap-1.5">
              {parsed.proximity_requirements.map((p: string) => {
                const pm = CATEGORY_META[p];
                const PIcon = pm?.icon ?? MapPin;
                return (
                  <span key={p} className="flex items-center gap-1 rounded-full border border-pink-500/20 bg-pink-500/[0.07] px-2.5 py-0.5 text-[12px] text-pink-300/75">
                    <PIcon className="h-3 w-3" />
                    {pm?.label ?? p.replace(/_/g, " ")}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Card footer — shows the normalized query string */}
      <div className="border-t border-white/[0.05] bg-white/[0.015] px-4 py-2.5">
        <p className="truncate text-[11px] text-white/20" title={parsed.metadata.normalized_query}>
          <span className="text-white/30">Normalized:</span> {parsed.metadata.normalized_query}
        </p>
      </div>
    </div>
  );
}

// ── Error card ────────────────────────────────────────────────────────────────
// Shown when the backend request fails.
function ErrorCard({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-500/20 bg-red-500/[0.05] px-4 py-3.5">
      <p className="text-[13px] text-red-400/80">{message}</p>
    </div>
  );
}

// ── Conversation item ─────────────────────────────────────────────────────────
// One user query + its AI response card, rendered as a recommendation block.
function ConversationItem({
  userMsg,
  aiMsg,
}: {
  userMsg: ChatMessage;
  aiMsg: ChatMessage | undefined;
}) {
  const isError = aiMsg?.content.startsWith("⚠️");

  return (
    <div className="space-y-3">
      {/* User query — shown as a compact search row, not a chat bubble */}
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-600/25 text-violet-400">
          <Search className="h-3 w-3" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium leading-snug text-white/65 break-words">
            {userMsg.content}
          </p>
          <p className="mt-0.5 text-[11px] text-white/20">
            {userMsg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
      </div>

      {/* AI response — structured card if data available, fallback to markdown */}
      {aiMsg && (
        isError ? (
          <ErrorCard message={aiMsg.content} />
        ) : aiMsg.parsedData ? (
          // Rich information card — the main new UI
          <UnderstandingCard parsed={aiMsg.parsedData} />
        ) : (
          // Fallback markdown card for edge cases without structured data
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3.5">
            <div className="prose prose-invert prose-sm max-w-none prose-p:my-1 prose-code:text-violet-300 text-white/65">
              <ReactMarkdown>{aiMsg.content}</ReactMarkdown>
            </div>
          </div>
        )
      )}
    </div>
  );
}

// ── Main AiPanel component ────────────────────────────────────────────────────
// All state variables, refs, effects, and handlers are 100% unchanged.
// Only the JSX structure and styling have been redesigned.
function AiPanel({ onClose }: { onClose: () => void }) {

  // ── State — identical to the original ──────────────────────────────────────
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // ── Refs — identical to the original ───────────────────────────────────────
  const messagesEndRef = useRef<HTMLDivElement>(null);  // auto-scroll anchor
  const textareaRef = useRef<HTMLTextAreaElement>(null); // input auto-resize

  // ── Effect: auto-scroll to bottom on new messages — unchanged ──────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // ── Effect: auto-resize textarea height — unchanged ────────────────────────
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 100)}px`;
  }, [input]);

  // ── Effect: close panel on Escape key — unchanged ──────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  // ── handleSend — logic identical, now also stores parsedData on aiMsg ──────
  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const parsed = await parseQuery(trimmed);

      // ── Log the structured JSON to the browser console ──────────────────────
      // Open DevTools (F12) → Console tab to inspect this output.
      // This is the exact JSON your Google Places API integration will consume.
      console.log("📍 Parsed Query JSON →", JSON.stringify(parsed, null, 2));

      const readableReply = formatParsedResult(parsed);

      const aiMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: readableReply,
        timestamp: new Date(),
        parsedData: parsed, // stored here so UnderstandingCard can render rich UI
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      const errMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "⚠️ Could not reach the parser. Make sure your backend is running on port 8000.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
      textareaRef.current?.focus();
    }
  };

  // ── handleKeyDown — Enter sends, Shift+Enter = new line — unchanged ─────────
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ── handlePromptClick — fills input with an example prompt ─────────────────
  const handlePromptClick = useCallback((prompt: string) => {
    setInput(prompt);
    setTimeout(() => textareaRef.current?.focus(), 50);
  }, []);

  // ── Build conversation pairs for rendering ──────────────────────────────────
  // Pair each user message with its corresponding assistant reply by index.
  const userMessages = messages.filter((m) => m.role === "user");
  const aiMessages   = messages.filter((m) => m.role === "assistant");
  const pairs = userMessages.map((userMsg, i) => ({
    userMsg,
    aiMsg: aiMessages[i],
  }));

  // ── JSX — completely redesigned layout (all logic above is unchanged) ───────
  return (
    <div
      id="ai-panel"
      role="dialog"
      aria-label="AI Recommendations panel"
      className="flex h-full flex-col bg-[#0d0d12] text-white"
      style={{ borderLeft: "1px solid rgba(255,255,255,0.06)" }}
    >

      {/* ════════════════════════════════════════════════════════════════════════
          HEADER — fixed/sticky. Contains title, search input.
          ════════════════════════════════════════════════════════════════════════ */}
      <div className="shrink-0 border-b border-white/[0.06] bg-[#0d0d12]">

        {/* Title row */}
        <div className="flex items-center gap-3 px-5 pb-3 pt-4">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-[0_0_16px_rgba(124,58,237,0.4)]">
            <Sparkles className="h-4 w-4 text-white" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold leading-none text-white">AI Recommendations</p>
            <p className="mt-0.5 text-[10px] leading-none text-white/30">Natural language search</p>
          </div>
          {/* Close button — triggers onClose which collapses the panel */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI panel"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/30 transition-colors duration-150 hover:bg-white/[0.06] hover:text-white/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search bar — moved from the bottom to the header for a dashboard feel */}
        <div className="px-4 pb-4">
          <div
            className={`flex items-end gap-2 rounded-xl border px-3.5 py-2.5 transition-all duration-200 ${
              isLoading
                ? "border-white/[0.05] bg-white/[0.02] opacity-60"
                : "border-white/[0.08] bg-white/[0.04] focus-within:border-violet-500/40 focus-within:bg-white/[0.06] focus-within:shadow-[0_0_0_3px_rgba(139,92,246,0.08)]"
            }`}
          >
            <Search className="mb-0.5 h-4 w-4 shrink-0 text-white/25" aria-hidden />
            {/* Textarea — Enter sends, Shift+Enter = new line (unchanged behavior) */}
            <textarea
              ref={textareaRef}
              id="ai-input"
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              placeholder="Ask anything about this area..."
              aria-label="Search query"
              className="flex-1 resize-none bg-transparent text-[13px] text-white placeholder:text-white/25 outline-none disabled:opacity-40 max-h-[100px] leading-relaxed"
              style={{ minHeight: "22px" }}
            />
            {/* Send button — disabled when empty or loading */}
            <button
              type="button"
              id="ai-send-btn"
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              aria-label="Send query"
              className="mb-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white transition-all duration-150 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-30 shadow-[0_0_10px_rgba(124,58,237,0.35)] disabled:shadow-none"
            >
              {/* Spinner during loading, Send icon otherwise */}
              {isLoading ? (
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
          <p className="mt-1.5 text-center text-[10px] text-white/15">
            Enter to search · Shift+Enter for new line
          </p>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════════
          CONTENT — scrollable recommendation area
          ════════════════════════════════════════════════════════════════════════ */}
      <div
        className="flex-1 overflow-y-auto px-4 py-4 space-y-5"
        style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,0.06) transparent" }}
        aria-live="polite"
      >
        {/* Empty state — shown before any query is sent */}
        {messages.length === 0 && !isLoading && (
          <EmptyState onPromptClick={handlePromptClick} />
        )}

        {/* Conversation history — each pair renders as a recommendation block */}
        {pairs.map(({ userMsg, aiMsg }) => (
          <ConversationItem key={userMsg.id} userMsg={userMsg} aiMsg={aiMsg} />
        ))}

        {/* Loading state — shows the query being processed + skeleton cards */}
        {isLoading && (
          <div className="space-y-3">
            {/* Show the query currently being processed */}
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-600/25 text-violet-400">
                <Search className="h-3 w-3" />
              </div>
              <p className="text-[13px] font-medium text-white/50 break-words">
                {userMessages.at(-1)?.content}
              </p>
            </div>
            {/* Skeleton placeholder cards */}
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {/* Scroll anchor — scrolled into view when new messages arrive */}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}

export default AiPanel;
