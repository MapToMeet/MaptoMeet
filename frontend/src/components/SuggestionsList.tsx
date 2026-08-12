// SuggestionsList — autocomplete dropdown for the route search inputs.
// REDESIGNED: from a white dropdown → dark glassmorphism dropdown matching the map theme.
// All keyboard navigation logic (ArrowUp/Down, Enter, Escape) is 100% unchanged.

import { useEffect, useRef, useState } from "react";
import type { Place } from "../types/location";
import { MapPin } from "lucide-react";

type SuggestionsListProps = {
  suggestions: Place[];
  onSelect: (suggestion: Place) => void;
};

// ── Helper: split "Place Name, City, Country" into title + subtitle ──────────
// Logic unchanged from original.
function splitPlaceName(name: string): { title: string; subtitle: string | null } {
  const parts = name.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length <= 1) {
    return { title: name, subtitle: null };
  }
  return {
    title: parts[0],
    subtitle: parts.slice(1).join(", "),
  };
}

// ── Component ─────────────────────────────────────────────────────────────────
function SuggestionsList({ suggestions, onSelect }: SuggestionsListProps) {
  const [activeIndex, setActiveIndex] = useState(-1); // keyboard-selected row
  const listRef = useRef<HTMLUListElement>(null);

  // Reset active highlight when suggestions change — unchanged
  useEffect(() => {
    setActiveIndex(-1);
  }, [suggestions]);

  if (suggestions.length === 0) {
    return null;
  }

  // Keyboard navigation — logic unchanged
  const handleKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) =>
        index < suggestions.length - 1 ? index + 1 : 0,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) =>
        index > 0 ? index - 1 : suggestions.length - 1,
      );
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      onSelect(suggestions[activeIndex]);
    } else if (event.key === "Escape") {
      setActiveIndex(-1);
    }
  };

  return (
    <ul
      ref={listRef}
      className="absolute left-0 top-[calc(100%+6px)] z-[1100] max-h-[260px] w-full list-none overflow-y-auto rounded-xl border border-white/[0.09] p-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
      style={{
        background: "rgba(15,15,20,0.95)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        scrollbarWidth: "thin",
        scrollbarColor: "rgba(255,255,255,0.08) transparent",
      }}
      role="listbox"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {/* Section label */}
      <li className="px-3 pb-1.5 pt-1">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-white/25">
          Suggestions
        </span>
      </li>

      {suggestions.map((suggestion, index) => {
        const { title, subtitle } = splitPlaceName(suggestion.name);
        const isActive = index === activeIndex;

        return (
          <li
            key={`${suggestion.latitude}-${suggestion.longitude}`}
            role="option"
            aria-selected={isActive}
          >
            <button
              type="button"
              className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-all duration-100 ${
                isActive
                  ? "bg-white/[0.08] text-white"
                  : "text-white/60 hover:bg-white/[0.05] hover:text-white/80"
              }`}
              onClick={() => onSelect(suggestion)}
              onMouseEnter={() => setActiveIndex(index)}
            >
              {/* Location icon badge */}
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-100 ${
                  isActive
                    ? "bg-blue-500/25 text-blue-400"
                    : "bg-white/[0.06] text-white/30"
                }`}
                aria-hidden
              >
                <MapPin className="h-3.5 w-3.5" />
              </span>

              {/* Place name + subtitle */}
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-[13px] font-medium leading-snug ${isActive ? "text-white" : "text-white/70"}`}>
                  {title}
                </span>
                {subtitle && (
                  <span className="mt-0.5 block truncate text-[11px] text-white/30">
                    {subtitle}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default SuggestionsList;
