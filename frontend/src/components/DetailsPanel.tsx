// DetailsPanel — shows route summary (distance + duration) after a route is calculated.
// REDESIGNED: from plain white card → dark glassmorphism floating card matching the map theme.
// All props, formatDistance, and formatDuration logic are 100% unchanged.

import type { Place, RouteMeta } from "../types/location";
import { MapPin, Clock, ArrowRight, Navigation } from "lucide-react";

type DetailsPanelProps = {
  source: Place;
  destination: Place;
  routeMeta: RouteMeta;
};

// ── Formatting helpers — unchanged ────────────────────────────────────────────
function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`;
  }
  return `${Math.round(meters)} m`;
}

function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return `${hours} h ${remaining} min`;
}

// ── Component ─────────────────────────────────────────────────────────────────
function DetailsPanel({ source, destination, routeMeta }: DetailsPanelProps) {
  return (
    // Positioned bottom-left so it doesn't overlap the search bar or AI panel
    <aside
      className="pointer-events-none absolute bottom-6 left-4 z-20 w-72 sm:left-5 sm:w-80"
      aria-label="Route details"
    >
      <div
        className="pointer-events-auto overflow-hidden rounded-2xl border border-white/[0.09] shadow-[0_8px_32px_rgba(0,0,0,0.45)]"
        style={{
          background: "rgba(13,13,18,0.85)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
        }}
      >
        {/* Header row */}
        <div className="flex items-center gap-2 border-b border-white/[0.07] px-4 py-3">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-500/20 text-blue-400">
            <Navigation className="h-3.5 w-3.5" />
          </div>
          <span className="text-[12px] font-semibold uppercase tracking-wider text-white/40">
            Route
          </span>
        </div>

        {/* Source → Destination */}
        <div className="px-4 py-3.5 space-y-3">
          {/* From */}
          <div className="flex items-start gap-3">
            <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" aria-hidden />
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-wider text-white/30">From</p>
              <p className="mt-0.5 truncate text-[13px] font-medium text-white/80">{source.name}</p>
            </div>
          </div>

          {/* Arrow connector */}
          <div className="ml-[4.5px] flex items-center gap-2">
            <div className="flex flex-col gap-[3px]">
              <span className="h-[3px] w-[3px] rounded-full bg-white/15" />
              <span className="h-[3px] w-[3px] rounded-full bg-white/15" />
              <span className="h-[3px] w-[3px] rounded-full bg-white/15" />
            </div>
          </div>

          {/* To */}
          <div className="flex items-start gap-3">
            <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.6)]" aria-hidden />
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-wider text-white/30">To</p>
              <p className="mt-0.5 truncate text-[13px] font-medium text-white/80">{destination.name}</p>
            </div>
          </div>
        </div>

        {/* Distance + Duration stats bar */}
        <div className="flex items-center divide-x divide-white/[0.07] border-t border-white/[0.07]">
          {/* Distance */}
          <div className="flex flex-1 items-center gap-2 px-4 py-3">
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-blue-400" aria-hidden />
            <div>
              <p className="text-[10px] text-white/30">Distance</p>
              <p className="text-[15px] font-bold text-white/90 leading-tight">
                {formatDistance(routeMeta.distance)}
              </p>
            </div>
          </div>

          {/* Duration */}
          <div className="flex flex-1 items-center gap-2 px-4 py-3">
            <Clock className="h-3.5 w-3.5 shrink-0 text-violet-400" aria-hidden />
            <div>
              <p className="text-[10px] text-white/30">Duration</p>
              <p className="text-[15px] font-bold text-white/90 leading-tight">
                {formatDuration(routeMeta.duration)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default DetailsPanel;
