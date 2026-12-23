type ClassId = "business" | "electric" | "van" | "first";

type VehicleClass = {
  id: ClassId;
  name: string;
  vehicle: string;
  maxPassengers: number;
  hourlyRate: number;
  transferStart: number;
  transferPerKm: number;
  transferPerKmLong: number;
  transferMinimum: number;
  supplement: number;
};

const CLASSES: VehicleClass[] = [
  { id: "business", name: "Business Class", vehicle: "Mercedes-Benz E-Class", maxPassengers: 3, hourlyRate: 60, transferStart: 35, transferPerKm: 3.1, transferPerKmLong: 1.6, transferMinimum: 45, supplement: 0 },
  { id: "electric", name: "Electric Class", vehicle: "Mercedes-Benz EQE", maxPassengers: 3, hourlyRate: 60, transferStart: 35, transferPerKm: 3.1, transferPerKmLong: 1.6, transferMinimum: 45, supplement: 10 },
  { id: "van", name: "Business Van/SUV", vehicle: "Mercedes-Benz V-Class", maxPassengers: 7, hourlyRate: 78, transferStart: 45, transferPerKm: 4.7, transferPerKmLong: 2, transferMinimum: 63, supplement: 0 },
  { id: "first", name: "First Class", vehicle: "Mercedes-Benz S-Class", maxPassengers: 3, hourlyRate: 110, transferStart: 70, transferPerKm: 5.4, transferPerKmLong: 2.7, transferMinimum: 112, supplement: 0 },
];

const VAT_RATE = 9;
const LONG_KM = 30;
const FREE_CANCEL_HOURS = 24;
const PICKUP_AIRPORTS = new Set([
  "ChIJLRb94DThxUcRiPHO8YMV1cc",
  "ChIJ85n7vqnhxUcRsnUZnhMexhs",
  "ChIJ4VDTniXLxUcRglqzZ0Vw9ro",
]);
const AIRPORTS = new Set([
  ...PICKUP_AIRPORTS,
  "ChIJ83Z5piPLxUcRAh853jZ_S-E",
  "ChIJD8ehowvbxkcROiMX95VI9Y4",
  "ChIJRbIRU3XBwEcRdGhp1vSmuM0",
  "ChIJARyCGOAtyEcRqwUephW_e3Q",
]);

function vatParts(amount: number) {
  const fare = Math.round((amount / (1 + VAT_RATE / 100)) * 100) / 100;
  const vat = Math.round((amount - fare) * 100) / 100;
  return { fare, vat, amount };
}

function transferAmount(cls: VehicleClass, km: number) {
  const billedKm = Math.max(0, km);
  const kmPrice =
    billedKm <= LONG_KM
      ? billedKm * cls.transferPerKm
      : LONG_KM * cls.transferPerKm + (billedKm - LONG_KM) * cls.transferPerKmLong;
  return Math.round(Math.max(cls.transferMinimum, cls.transferStart + kmPrice) + cls.supplement);
}

function hourlyAmount(cls: VehicleClass, hours: number) {
  return Math.round(cls.hourlyRate * hours + cls.supplement);
}

function amsterdamNow(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Amsterdam",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

export function earliestPickup(now = new Date()) {
  const lead = new Date(now.getTime() + 60 * 60 * 1000);
  const rounded = new Date(Math.ceil(lead.getTime() / (10 * 60 * 1000)) * 10 * 60 * 1000);
  return amsterdamNow(rounded);
}

export function tooSoon(date?: string, time?: string) {
  if (!date || !time) return false;
  const earliest = earliestPickup();
  return date < earliest.date || (date === earliest.date && time < earliest.time);
}

function looksLikeAirport(address?: string) {
  return !!address && /schiphol|airport|luchthaven|rotterdam the hague|eindhoven airport/i.test(address);
}

function isPickupAirport(place?: { address?: string; placeId?: string }) {
  return PICKUP_AIRPORTS.has(place?.placeId ?? "") || /schiphol|amsterdam airport|rotterdam the hague|rotterdam airport/i.test(place?.address ?? "");
}

function isAirport(place?: { address?: string; placeId?: string }) {
  return AIRPORTS.has(place?.placeId ?? "") || looksLikeAirport(place?.address);
}

function tripKm(pickup: { lat?: number; lng?: number }, dropoff?: { lat?: number; lng?: number }) {
  if (pickup.lat != null && pickup.lng != null && dropoff?.lat != null && dropoff.lng != null) {
    return haversineKm({ lat: pickup.lat, lng: pickup.lng }, { lat: dropoff.lat, lng: dropoff.lng });
  }
  return 20;
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)) * 1.3;
}

export type QuoteRequest = {
  service: "transfer" | "hourly";
  pickup: { address: string; lat?: number; lng?: number; placeId?: string };
  dropoff?: { address: string; lat?: number; lng?: number; placeId?: string };
  hours?: number;
  date?: string;
  pickupTime?: string;
  routeKm?: number;
  routeMinutes?: number;
  path?: Array<{ lat: number; lng: number }>;
};

export function buildQuote(input: QuoteRequest) {
  const km = input.service === "hourly" ? 0 : Math.max(0.1, input.routeKm ?? tripKm(input.pickup, input.dropoff));
  const classes = CLASSES.map((cls) => {
    const amount = input.service === "hourly" ? hourlyAmount(cls, input.hours ?? 2) : transferAmount(cls, km);
    const { vat } = vatParts(amount);
    return {
      id: cls.id,
      name: cls.name,
      vehicle: cls.vehicle,
      maxPassengers: cls.maxPassengers,
      amount,
      vatAmount: vat,
    };
  });
  return {
    classes,
    routeKm: input.service === "hourly" ? undefined : Math.round(km * 10) / 10,
    routeMinutes: input.routeMinutes,
    path: input.path,
    includedKm: input.service === "hourly" ? (input.hours ?? 2) * 40 : undefined,
    freeWaitMinutes:
      input.service === "transfer" && isPickupAirport(input.pickup)
        ? 60
        : input.service === "transfer"
          ? 15
          : 0,
    freeCancellationHours: FREE_CANCEL_HOURS,
    earliestPickup: earliestPickup(),
    payOnline: Boolean(Deno.env.get("MOLLIE_API_KEY")),
    pickupIsAirport: isAirport(input.pickup) || isAirport(input.dropoff),
    hours: { min: 2, max: 24 },
  };
}

function flightNumberOk(value: string) {
  return /^[A-Z0-9]{2,3}\s?\d{1,4}[A-Z]?$/.test(value.trim().toUpperCase()) || /^[A-Z0-9-]{3,10}$/.test(value.trim().toUpperCase());
}

export async function lookupFlight(flightNumber: string, date: string) {
  const name = flightNumber.replace(/\s+/g, "").toUpperCase();
  if (!flightNumberOk(name)) return { status: "invalid" as const };
  const clientId = Deno.env.get("SCHIPHOL_CLIENT_ID");
  const clientSecret = Deno.env.get("SCHIPHOL_CLIENT_SECRET");
  if (!clientId || !clientSecret) return { status: "manual" as const, reason: "unavailable" as const };
  try {
    const tokenRes = await fetch("https://api.auth.schiphol.nl/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
        audience: "https://api.schiphol.nl/public",
      }),
    });
    if (!tokenRes.ok) return { status: "manual" as const, reason: "unavailable" as const };
    const token = (await tokenRes.json()) as { access_token: string };
    const url = new URL("https://api.schiphol.nl/public/public-flights/v4/flights");
    url.searchParams.set("flightName", name);
    url.searchParams.set("scheduleDate", date);
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token.access_token}`, Accept: "application/json" },
    });
    if (res.status === 404) return { status: "not_found" as const };
    if (!res.ok) return { status: "manual" as const, reason: "unavailable" as const };
    const data = (await res.json()) as { flights?: Array<Record<string, unknown>> };
    const flights = data.flights ?? [];
    if (!flights.length) return { status: "manual" as const, reason: "not_published" as const };
    const arrival = flights.find((f) => String(f.flightDirection).toUpperCase() === "A") ?? flights[0];
    if (String(arrival.flightDirection).toUpperCase() === "D") return { status: "departing" as const };
    const state = String(arrival.publicFlightState ?? "").toLowerCase();
    if (state.includes("cancel")) return { status: "cancelled" as const };
    if (state.includes("divert")) return { status: "diverted" as const };
    const schedule = String(arrival.scheduleDateTime ?? `${date}T12:00:00`);
    const route = Array.isArray(arrival.route) ? (arrival.route as string[]) : String(arrival.route ?? "").split("-");
    return {
      status: "verified" as const,
      flight: {
        flightName: String(arrival.flightName ?? name),
        origin: { iata: route[0], city: route[0] },
        destination: { iata: "AMS", city: "Amsterdam" },
        scheduledLanding: schedule,
        estimatedLanding: arrival.estimatedLandingTime ? String(arrival.estimatedLandingTime) : undefined,
        actualLanding: arrival.actualLandingTime ? String(arrival.actualLandingTime) : undefined,
        terminal: arrival.terminal ? String(arrival.terminal) : undefined,
      },
    };
  } catch {
    return { status: "manual" as const, reason: "unavailable" as const };
  }
}

export function classById(id: string) {
  return CLASSES.find((c) => c.id === id);
}
