import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { copy } from "../lib/copy";
import { loadGoogleMaps, mapsKey } from "../lib/maps";
import { shortPlace } from "../lib/time";
import type { PlaceValue } from "../lib/types";

const LIGHT = {
  background: "#f7f4ee",
  foreground: "#1b1b19",
  styles: styles({
    land: "#efe9e0",
    park: "#dfe2d2",
    road: "#fffdf9",
    roadEdge: "#ded7cc",
    highway: "#fffdf9",
    water: "#c3d2d3",
    text: "#6e6961",
    halo: "#f7f4ee",
  }),
};

const DARK = {
  background: "#151413",
  foreground: "#fffdf9",
  styles: styles({
    land: "#201e1c",
    park: "#282c24",
    road: "#33312d",
    roadEdge: "#201e1c",
    highway: "#423f3a",
    water: "#192830",
    text: "#bbb5ab",
    halo: "#151413",
  }),
};

function styles(e: Record<string, string>): google.maps.MapTypeStyle[] {
  return [
    { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
    { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
    { featureType: "poi.business", stylers: [{ visibility: "off" }] },
    { featureType: "administrative.land_parcel", stylers: [{ visibility: "off" }] },
    { elementType: "geometry", stylers: [{ color: e.land }] },
    { elementType: "labels.text.fill", stylers: [{ color: e.text }] },
    { elementType: "labels.text.stroke", stylers: [{ color: e.halo }] },
    { featureType: "poi", elementType: "geometry", stylers: [{ color: e.land }] },
    { featureType: "poi.park", elementType: "geometry", stylers: [{ color: e.park }] },
    { featureType: "road", elementType: "geometry.fill", stylers: [{ color: e.road }] },
    { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: e.roadEdge }] },
    { featureType: "road.highway", elementType: "geometry.fill", stylers: [{ color: e.highway }] },
    { featureType: "transit", elementType: "geometry", stylers: [{ color: e.park }] },
    { featureType: "water", elementType: "geometry", stylers: [{ color: e.water }] },
  ];
}

function hasCoords(place?: PlaceValue) {
  return place?.lat != null && place?.lng != null;
}

export function TripMap({
  pickup,
  dropoff,
  path,
  pickupTime,
  dropoffTime,
  hourly,
}: {
  pickup: PlaceValue;
  dropoff?: PlaceValue;
  path?: Array<{ lat: number; lng: number }>;
  pickupTime: string;
  dropoffTime?: string | null;
  hourly?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [anchors, setAnchors] = useState<HTMLDivElement[]>([]);
  const dark = typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = dark ? DARK : LIGHT;
  const points = useMemo(
    () => [pickup, hourly ? undefined : dropoff].filter((p): p is PlaceValue => !!p && hasCoords(p)),
    [pickup, dropoff, hourly],
  );

  useEffect(() => {
    if (!mapsKey() || !ref.current) return;
    let cancelled = false;
    loadGoogleMaps()
      .then(() => {
        if (cancelled || !ref.current) return;
        setMap(
          new google.maps.Map(ref.current, {
            center: { lat: 52.3676, lng: 4.9041 },
            zoom: 12,
            styles: theme.styles,
            backgroundColor: theme.background,
            disableDefaultUI: true,
            clickableIcons: false,
            gestureHandling: "cooperative",
          }),
        );
      })
      .catch((err) => console.error("[chauffeur] map failed:", err));
    return () => {
      cancelled = true;
    };
  }, [theme.background, theme.styles]);

  useEffect(() => {
    map?.setOptions({ styles: theme.styles });
  }, [map, theme.styles]);

  useEffect(() => {
    if (!map) return;
    const markers = points.map(
      (place, i) =>
        new google.maps.Marker({
          map,
          position: { lat: place.lat!, lng: place.lng! },
          optimized: false,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: i === 0 ? theme.foreground : theme.background,
            fillOpacity: 1,
            strokeColor: i === 0 ? theme.background : theme.foreground,
            strokeWeight: 3,
          },
        }),
    );
    const overlays = points.map((place) => {
      const anchor = document.createElement("div");
      anchor.style.position = "absolute";
      const overlay = new google.maps.OverlayView();
      overlay.onAdd = () => overlay.getPanes()?.floatPane.appendChild(anchor);
      overlay.draw = () => {
        const pos = overlay.getProjection()?.fromLatLngToDivPixel(new google.maps.LatLng(place.lat!, place.lng!));
        if (pos) {
          anchor.style.left = `${pos.x}px`;
          anchor.style.top = `${pos.y}px`;
        }
      };
      overlay.onRemove = () => anchor.remove();
      overlay.setMap(map);
      return { overlay, anchor };
    });
    setAnchors(overlays.map((o) => o.anchor));
    const line = path?.length
      ? new google.maps.Polyline({
          map,
          path,
          strokeColor: theme.foreground,
          strokeOpacity: 0.9,
          strokeWeight: 4,
        })
      : points.length === 2
        ? new google.maps.Polyline({
            map,
            path: points.map((p) => ({ lat: p.lat!, lng: p.lng! })),
            geodesic: true,
            strokeOpacity: 0,
            icons: [
              {
                icon: { path: "M 0,-1 0,1", strokeOpacity: 0.9, strokeColor: theme.foreground, scale: 3 },
                offset: "0",
                repeat: "14px",
              },
            ],
          })
        : null;
    if (points.length === 2) {
      const bounds = new google.maps.LatLngBounds();
      points.forEach((p) => bounds.extend({ lat: p.lat!, lng: p.lng! }));
      path?.forEach((p) => bounds.extend(p));
      const width = ref.current?.clientWidth ?? 380;
      const height = ref.current?.clientHeight ?? 240;
      map.fitBounds(bounds, {
        top: Math.min(112, height * 0.3),
        right: Math.min(136, width * 0.3),
        bottom: Math.min(112, height * 0.3),
        left: Math.min(136, width * 0.3),
      });
    } else if (points.length === 1) {
      map.setCenter({ lat: points[0].lat!, lng: points[0].lng! });
      map.setZoom(14);
    }
    return () => {
      markers.forEach((m) => m.setMap(null));
      line?.setMap(null);
      overlays.forEach((o) => o.overlay.setMap(null));
    };
  }, [map, points, path, theme.background, theme.foreground]);

  const labels = [
    { title: copy.mapPickup, place: pickup.address, time: pickupTime, strong: !hourly },
    !hourly && dropoff
      ? { title: copy.mapDropoff, place: dropoff.address, time: dropoffTime ?? "–", strong: false }
      : null,
  ].filter(Boolean) as Array<{ title: string; place: string; time: string; strong: boolean }>;

  const flip = points.map((place, i) => points.length === 2 && (place.lat ?? 0) >= (points[1 - i].lat ?? 0));

  return (
    <>
      <div ref={ref} className="absolute inset-0 bg-band" />
      {anchors.map((anchor, i) =>
        labels[i]
          ? createPortal(
              <div
                className={
                  flip[i]
                    ? "absolute bottom-3.5 left-0 flex -translate-x-1/2 flex-col-reverse items-center"
                    : "absolute left-0 top-3.5 flex -translate-x-1/2 flex-col items-center"
                }
              >
                <span
                  className={
                    flip[i]
                      ? "h-2.5 w-2.5 -translate-y-[5px] rotate-45 border-b border-e border-hairline bg-background"
                      : "h-2.5 w-2.5 translate-y-[5px] rotate-45 border-s border-t border-hairline bg-background"
                  }
                />
                <div className="flex w-max max-w-64 overflow-hidden rounded-md border border-hairline bg-background shadow-md">
                  <div className="min-w-0 px-2.5 py-1.5">
                    <div className="text-xs font-medium">{labels[i].title}</div>
                    <div className="truncate text-[11px] text-muted-foreground">{shortPlace(labels[i].place)}</div>
                  </div>
                  <div
                    className={`flex items-center px-2.5 font-mono text-xs ${
                      labels[i].strong ? "bg-primary text-primary-foreground" : "bg-foreground text-background"
                    }`}
                  >
                    {labels[i].time}
                  </div>
                </div>
              </div>,
              anchor,
            )
          : null,
      )}
    </>
  );
}
