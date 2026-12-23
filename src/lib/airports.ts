export const PICKUP_AIRPORTS = new Map<string, "AMS" | "AMS_JET" | "RTM_JET">([
  ["ChIJLRb94DThxUcRiPHO8YMV1cc", "AMS"],
  ["ChIJ85n7vqnhxUcRsnUZnhMexhs", "AMS_JET"],
  ["ChIJ4VDTniXLxUcRglqzZ0Vw9ro", "RTM_JET"],
]);

export const OTHER_AIRPORTS = new Set([
  "ChIJ83Z5piPLxUcRAh853jZ_S-E",
  "ChIJD8ehowvbxkcROiMX95VI9Y4",
  "ChIJRbIRU3XBwEcRdGhp1vSmuM0",
  "ChIJARyCGOAtyEcRqwUephW_e3Q",
]);

export const AIRPORT_META = {
  AMS: { city: "Amsterdam", iata: "AMS" },
  AMS_JET: { city: "Amsterdam", iata: "AMS" },
  RTM_JET: { city: "Rotterdam", iata: "RTM" },
} as const;

export function pickupAirport(placeId?: string) {
  return placeId ? PICKUP_AIRPORTS.get(placeId) : undefined;
}

export function isAirportPlace(placeId?: string) {
  return !!placeId && (PICKUP_AIRPORTS.has(placeId) || OTHER_AIRPORTS.has(placeId));
}

export function looksLikeAirport(address: string) {
  return /schiphol|airport|luchthaven|rotterdam the hague|eindhoven airport/i.test(address);
}
