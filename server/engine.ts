import {
  CLASSES,
  FREE_CANCEL_HOURS,
  hourlyAmount,
  transferAmount,
  vatParts,
  type ClassId,
} from "../src/lib/classes";
import { earliestPickup } from "../src/lib/time";
import { isAirportFromPlace, pickupAirportFromPlace } from "../src/lib/airports";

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
  const km =
    input.service === "hourly"
      ? 0
      : Math.max(0.1, input.routeKm ?? tripKm(input.pickup, input.dropoff));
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
  const airport = isAirportFromPlace(input.pickup, true) || isAirportFromPlace(input.dropoff ?? { address: "" }, true);
  return {
    classes,
    routeKm: input.service === "hourly" ? undefined : Math.round(km * 10) / 10,
    routeMinutes: input.routeMinutes,
    path: input.path,
    includedKm: input.service === "hourly" ? (input.hours ?? 2) * 40 : undefined,
    freeWaitMinutes:
      input.service === "transfer" && pickupAirportFromPlace(input.pickup, true) ? 60 : input.service === "transfer" ? 15 : 0,
    freeCancellationHours: FREE_CANCEL_HOURS,
    earliestPickup: earliestPickup(),
    payOnline: Boolean(process.env.MOLLIE_API_KEY),
    pickupIsAirport: airport,
    hours: { min: 2, max: 24 },
  };
}

function tripKm(
  pickup: { lat?: number; lng?: number },
  dropoff?: { lat?: number; lng?: number },
) {
  if (pickup.lat != null && pickup.lng != null && dropoff?.lat != null && dropoff.lng != null) {
    return haversineKm({ lat: pickup.lat, lng: pickup.lng }, { lat: dropoff.lat, lng: dropoff.lng });
  }
  return 20;
}

export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)) * 1.3;
}

export function flightNumberOk(value: string) {
  return /^[A-Z0-9]{2,3}\s?\d{1,4}[A-Z]?$/.test(value.trim().toUpperCase()) || /^[A-Z0-9-]{3,10}$/.test(value.trim().toUpperCase());
}

export async function lookupFlight(flightNumber: string, date: string) {
  const name = flightNumber.replace(/\s+/g, "").toUpperCase();
  if (!flightNumberOk(name)) return { status: "invalid" as const };
  const clientId = process.env.SCHIPHOL_CLIENT_ID;
  const clientSecret = process.env.SCHIPHOL_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return { status: "manual" as const, reason: "unavailable" as const };
  }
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

export function newId() {
  return crypto.randomUUID();
}

export type StoredBooking = {
  id: string;
  status: string;
  email: string;
  amount: number;
  payOnline: boolean;
  classId: ClassId;
  payload: unknown;
  createdAt: string;
};
