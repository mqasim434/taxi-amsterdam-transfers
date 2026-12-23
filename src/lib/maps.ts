export type PlaceSuggestion = {
  displayName: string;
  formattedAddress: string;
  placeId: string;
  mainText: string;
  secondaryText: string;
};

export type ResolvedPlace = {
  address: string;
  lat: number;
  lng: number;
  placeId: string;
};

declare global {
  interface Window {
    google?: typeof google;
    initGoogleMaps?: () => void;
  }
}

const KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

let loadPromise: Promise<void> | null = null;
let sessionToken: google.maps.places.AutocompleteSessionToken | null = null;

export function mapsKey() {
  return KEY ?? "";
}

export function mapsEnabled() {
  return !!mapsKey();
}

export function loadGoogleMaps() {
  if (!KEY) return Promise.reject(new Error("Missing Google Maps key"));
  if (window.google?.maps) return Promise.resolve();
  if (loadPromise) return loadPromise;
  loadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>("script[data-google-maps]");
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Maps failed")));
      return;
    }
    window.initGoogleMaps = () => resolve();
    const script = document.createElement("script");
    script.dataset.googleMaps = "true";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${KEY}&libraries=marker,places&loading=async&v=weekly&callback=initGoogleMaps`;
    script.async = true;
    script.onerror = () => reject(new Error("Maps failed"));
    document.head.appendChild(script);
  });
  return loadPromise;
}

async function placesLib() {
  await loadGoogleMaps();
  return (await google.maps.importLibrary("places")) as google.maps.PlacesLibrary;
}

function token() {
  if (!sessionToken) sessionToken = new google.maps.places.AutocompleteSessionToken();
  return sessionToken;
}

export async function searchAddresses(input: string): Promise<PlaceSuggestion[]> {
  const q = input.trim();
  if (!q) return [];
  const { AutocompleteSuggestion } = await placesLib();
  const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input: q,
    sessionToken: token(),
    includedRegionCodes: ["nl"],
    language: "nl",
    region: "nl",
  });
  return suggestions
    .map((s) => s.placePrediction)
    .filter((p): p is google.maps.places.PlacePrediction => !!p)
    .map((p) => {
      const formattedAddress = p.text?.toString() ?? "";
      const mainText = p.mainText?.toString() ?? "";
      const secondaryText = p.secondaryText?.toString() ?? "";
      return {
        displayName: mainText || formattedAddress,
        formattedAddress,
        placeId: p.placeId,
        mainText,
        secondaryText,
      };
    });
}

export async function resolvePlace(placeId: string, fallback: string): Promise<ResolvedPlace> {
  const lib = await placesLib();
  const place = new lib.Place({ id: placeId });
  await place.fetchFields({ fields: ["formattedAddress", "location", "id", "displayName"] });
  sessionToken = null;
  const lat = place.location?.lat();
  const lng = place.location?.lng();
  if (lat == null || lng == null) throw new Error("Place has no coordinates");
  return {
    address: place.formattedAddress || fallback,
    lat,
    lng,
    placeId: place.id || placeId,
  };
}

export async function reverseGeocode(lat: number, lng: number): Promise<ResolvedPlace> {
  await loadGoogleMaps();
  const geocoder = new google.maps.Geocoder();
  const { results } = await geocoder.geocode({ location: { lat, lng }, language: "nl", region: "nl" });
  const first = results[0];
  if (!first) throw new Error("No address");
  return {
    address: first.formatted_address,
    lat,
    lng,
    placeId: first.place_id,
  };
}

export async function computeRoute(
  origin: { lat: number; lng: number },
  dest: { lat: number; lng: number },
) {
  await loadGoogleMaps();
  const routes = (await google.maps.importLibrary("routes")) as google.maps.RoutesLibrary & {
    Route?: {
      computeRoutes: (req: unknown) => Promise<{
        routes?: Array<{
          distanceMeters?: number;
          durationMillis?: number;
          path?: Array<{ lat: number; lng: number }>;
        }>;
      }>;
    };
  };
  if (routes.Route?.computeRoutes) {
    const result = await routes.Route.computeRoutes({
      origin,
      destination: dest,
      travelMode: "DRIVING",
      routingPreference: "TRAFFIC_AWARE_OPTIMAL",
      departureTime: new Date(Date.now() + 30_000),
      fields: ["distanceMeters", "durationMillis", "path"],
    });
    const route = result.routes?.[0];
    if (route?.distanceMeters != null) {
      const seconds = Math.round((route.durationMillis ?? 0) / 1000);
      return {
        km: Math.round(route.distanceMeters / 100) / 10,
        minutes: Math.round(seconds / 60),
        path: route.path ?? [origin, dest],
      };
    }
  }
  const service = new google.maps.DirectionsService();
  const dir = await service.route({
    origin,
    destination: dest,
    travelMode: google.maps.TravelMode.DRIVING,
  });
  const leg = dir.routes[0]?.legs[0];
  const path =
    dir.routes[0]?.overview_path?.map((p) => ({ lat: p.lat(), lng: p.lng() })) ?? [origin, dest];
  return {
    km: Math.round((leg?.distance?.value ?? 0) / 100) / 10,
    minutes: Math.round((leg?.duration?.value ?? 0) / 60),
    path,
  };
}
