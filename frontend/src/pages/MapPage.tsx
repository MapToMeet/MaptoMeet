// MapPage — the main map screen.
// CHANGED: panel is now 40% wide by default (up from 33%).
// NEW: horizontal drag-to-resize handle between map and panel.
// Everything else — route state, handlers, map, search — is unchanged.

import { useCallback, useEffect, useRef, useState } from "react";
import DetailsPanel from "../components/DetailsPanel.tsx";
import MapView from "../components/MapView.tsx";
import SearchPanel from "../components/SearchPanel.tsx";
import AiPanel from "../components/AiPanel.tsx";
import AskAiButton from "../components/AskAiButton.tsx";
import type { Place, RouteMeta } from "../types/location";

function MapPage() {

  // ── Existing route state — unchanged ───────────────────────────────────────
  const [source, setSource] = useState<Place | null>(null);
  const [destination, setDestination] = useState<Place | null>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<[number, number][] | null>(null);
  const [routeMeta, setRouteMeta] = useState<RouteMeta | null>(null);

  // ── Panel open/close state — unchanged ─────────────────────────────────────
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);

  // ── NEW: panel width as percentage of the viewport (default 40%) ───────────
  const [panelWidth, setPanelWidth] = useState(40);

  // ── NEW: resize state refs (don't trigger re-renders during drag) ──────────
  const isResizing         = useRef(false);   // true while user is dragging
  const dragStartX         = useRef(0);        // mouse X when drag began
  const dragStartWidth     = useRef(40);       // panel width when drag began
  const [isDragging, setIsDragging] = useState(false); // used to disable transitions during drag
  const containerRef       = useRef<HTMLDivElement>(null);

  // ── NEW: mouse down on the resize handle — start dragging ─────────────────
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isResizing.current   = true;
    dragStartX.current   = e.clientX;
    dragStartWidth.current = panelWidth;
    setIsDragging(true);
    document.body.style.cursor     = "col-resize"; // change cursor globally
    document.body.style.userSelect = "none";       // prevent text selection while dragging
  }, [panelWidth]);

  // ── NEW: listen for mouse move/up globally while dragging ──────────────────
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing.current) return;

      const containerWidth = containerRef.current?.offsetWidth ?? window.innerWidth;
      // Moving mouse LEFT increases panel width (panel is on the right)
      const deltaX       = dragStartX.current - e.clientX;
      const deltaPct     = (deltaX / containerWidth) * 100;
      const newWidth     = dragStartWidth.current + deltaPct;

      // Clamp: minimum ~320px equivalent (~20%), maximum 60%
      const clamped = Math.max(20, Math.min(60, newWidth));
      setPanelWidth(clamped);
    };

    const handleMouseUp = () => {
      if (!isResizing.current) return;
      isResizing.current             = false;
      setIsDragging(false);
      document.body.style.cursor     = "";   // restore cursor
      document.body.style.userSelect = "";   // restore text selection
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup",   handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup",   handleMouseUp);
    };
  }, []); // runs once — handlers read refs so no dependency needed

  // ── Existing route handlers — unchanged ────────────────────────────────────
  const handleRouteReady = (
    sourcePlace: Place,
    destinationPlace: Place,
    coordinates: [number, number][],
    meta: RouteMeta,
  ) => {
    setSource(sourcePlace);
    setDestination(destinationPlace);
    setRouteCoordinates(coordinates);
    setRouteMeta(meta);
  };

  const handleRouteClear = () => {
    setRouteCoordinates(null);
    setRouteMeta(null);
  };

  // Smooth transition only when opening/closing, disabled while dragging
  const transitionStyle = isDragging ? "none" : "width 280ms ease-in-out";

  return (
    <div
      ref={containerRef}
      className="flex h-screen w-full overflow-hidden bg-background"
    >

      {/* ── Left side: Map + overlays ──────────────────────────────────────────
          flex-1 makes it fill all remaining space automatically.
          When panel opens, this side shrinks; when panel closes, it expands. */}
      <div
        className="relative overflow-hidden"
        style={{
          flex: 1,
          minWidth: 0,          // prevents flex overflow
          transition: transitionStyle,
        }}
      >
        {/* Map fills the container absolutely — unchanged */}
        <div className="absolute inset-0">
          <MapView
            source={source}
            destination={destination}
            routeCoordinates={routeCoordinates}
          />
        </div>

        {/* Route search bar — unchanged */}
        <SearchPanel
          onRouteReady={handleRouteReady}
          onRouteClear={handleRouteClear}
        />

        {/* Route details card — shown after a route is calculated — unchanged */}
        {routeMeta && source && destination && (
          <DetailsPanel
            source={source}
            destination={destination}
            routeMeta={routeMeta}
          />
        )}

        {/* Ask AI button — shown only when the panel is closed */}
        {!isAiPanelOpen && (
          <div className="absolute right-5 top-5 z-20">
            <AskAiButton onClick={() => setIsAiPanelOpen(true)} />
          </div>
        )}
      </div>

      {/* ── Resize handle — visible only when panel is open ───────────────────
          A thin vertical bar the user can drag left/right to resize the panel.
          Cursor changes to col-resize on hover. */}
      {isAiPanelOpen && (
        <div
          onMouseDown={handleResizeStart}
          aria-label="Resize panel"
          role="separator"
          aria-orientation="vertical"
          className="group relative z-30 flex w-[5px] shrink-0 cursor-col-resize flex-col items-center justify-center gap-1 bg-white/[0.04] transition-colors duration-150 hover:bg-violet-500/30 active:bg-violet-500/50"
        >
          {/* Three grip dots shown on hover */}
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-1 w-1 rounded-full bg-white/20 transition-all duration-150 group-hover:bg-violet-400/70 group-hover:scale-110"
              style={{ transitionDelay: `${i * 30}ms` }}
            />
          ))}
        </div>
      )}

      {/* ── Right side: AI Recommendations panel ──────────────────────────────
          Width animates from 0 → panelWidth% when opening.
          Transitions are disabled during drag for smooth resize feel.
          min-width of 320px is enforced via the clamp in handleMouseMove. */}
      <div
        className="overflow-hidden"
        style={{
          width:     isAiPanelOpen ? `${panelWidth}%` : "0px",
          flexShrink: 0,
          transition: transitionStyle,
        }}
      >
        {/* Inner div fills the container — AiPanel takes care of its own layout */}
        <div className="h-full w-full">
          <AiPanel onClose={() => setIsAiPanelOpen(false)} />
        </div>
      </div>
    </div>
  );
}

export default MapPage;
