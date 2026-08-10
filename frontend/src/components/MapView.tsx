import { useEffect, useMemo, useRef } from "react";
import Map, { Layer, Marker, Source, type MapRef } from "react-map-gl/mapbox";
import "mapbox-gl/dist/mapbox-gl.css";
import type { Place } from "../types/location";

type MapViewProps = {
  source: Place | null;
  destination: Place | null;
  routeCoordinates: [number, number][] | null;
};

const DEFAULT_VIEW = {
  longitude: 75.8577,
  latitude: 22.7196,
  zoom: 11,
};

function MapView({ source, destination, routeCoordinates }: MapViewProps) {
  const mapRef = useRef<MapRef | null>(null);

  const routeGeoJson = useMemo(() => {
    if (!routeCoordinates?.length) {
      return null;
    }

    return {
      type: "Feature" as const,
      properties: {},
      geometry: {
        type: "LineString" as const,
        coordinates: routeCoordinates,
      },
    };
  }, [routeCoordinates]);

  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map) {
      return;
    }

    if (routeCoordinates && routeCoordinates.length > 1) {
      const lons = routeCoordinates.map(([lon]) => lon);
      const lats = routeCoordinates.map(([, lat]) => lat);

      map.fitBounds(
        [
          [Math.min(...lons), Math.min(...lats)],
          [Math.max(...lons), Math.max(...lats)],
        ],
        { padding: 80, duration: 250 },
      );
      return;
    }

    if (source && destination) {
      map.fitBounds(
        [
          [source.longitude, source.latitude],
          [destination.longitude, destination.latitude],
        ],
        { padding: 100, duration: 200 },
      );
    }
  }, [routeCoordinates, source, destination]);

  const handleZoomIn = () => {
    mapRef.current?.getMap().zoomIn();
  };

  const handleZoomOut = () => {
    mapRef.current?.getMap().zoomOut();
  };

  return (
    <div className="relative h-full w-full">
      {/* CHANGED: top-20 — below the Ask AI button. Styled as dark glass to match app theme. */}
      <div className="absolute right-5 top-20 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Zoom in"
          className="
            flex h-10 w-10 items-center justify-center rounded-xl
            border border-white/[0.1]
            text-lg font-semibold text-white/70
            shadow-[0_4px_16px_rgba(0,0,0,0.4)]
            transition-all duration-150
            hover:bg-white/[0.12] hover:text-white hover:border-white/20
            active:scale-95
          "
          style={{
            background: "rgba(13,13,18,0.82)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
          }}
        >
          +
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="Zoom out"
          className="
            flex h-10 w-10 items-center justify-center rounded-xl
            border border-white/[0.1]
            text-lg font-semibold text-white/70
            shadow-[0_4px_16px_rgba(0,0,0,0.4)]
            transition-all duration-150
            hover:bg-white/[0.12] hover:text-white hover:border-white/20
            active:scale-95
          "
          style={{
            background: "rgba(13,13,18,0.82)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
          }}
        >
          −
        </button>
      </div>

      <Map
        ref={mapRef}
        mapboxAccessToken={import.meta.env.VITE_MAPBOX_ACCESS_TOKEN}
        initialViewState={DEFAULT_VIEW}
        style={{ width: "100%", height: "100%" }}
        mapStyle="mapbox://styles/mapbox/dark-v11"
      >
        {source && (
          <Marker
            longitude={source.longitude}
            latitude={source.latitude}
            anchor="center"
          >
            <div
              className="h-[18px] w-[18px] rounded-full border-[3px] border-white bg-success shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
              title="Source"
            />
          </Marker>
        )}

        {destination && (
          <Marker
            longitude={destination.longitude}
            latitude={destination.latitude}
            anchor="center"
          >
            <div
              className="h-[18px] w-[18px] rounded-full border-[3px] border-white bg-danger shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
              title="Destination"
            />
          </Marker>
        )}

        {routeGeoJson && (
          <Source id="route" type="geojson" data={routeGeoJson}>
            <Layer
              id="route-line"
              type="line"
              paint={{
                "line-color": "#3b82f6",
                "line-width": 5,
              }}
            />
          </Source>
        )}
      </Map>
    </div>
  );
}

export default MapView;
