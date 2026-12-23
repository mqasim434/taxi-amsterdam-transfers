import type { ClassId } from "./classes";

export type PlaceValue = {
  address: string;
  lat?: number;
  lng?: number;
  placeId?: string;
};

export type ServiceType = "transfer" | "hourly";
export type PickupMethod = "flight" | "time";
export type BookFor = "myself" | "guest";

export type BookingFormState = {
  service: ServiceType;
  pickup: PlaceValue;
  dropoff: PlaceValue;
  date: string;
  time: string;
  hours: number;
  classId: ClassId | "";
  flightNumber: string;
  pickupMethod: PickupMethod;
  bufferMinutes: number;
  landingTime: string;
  pickupSign: string;
  notes: string;
  costReference: string;
  name: string;
  email: string;
  phoneCountry: string;
  phone: string;
  company: string;
  bookFor: BookFor;
  guestTitle: string;
  guestFirstName: string;
  guestLastName: string;
  guestEmail: string;
  guestPhoneCountry: string;
  guestPhone: string;
};

export type FlightInfo = {
  flightName: string;
  origin?: { city?: string; iata?: string };
  destination?: { city?: string; iata?: string };
  scheduledLanding: string;
  estimatedLanding?: string;
  actualLanding?: string;
  terminal?: string;
};

export type FlightCheck =
  | { status: "loading" }
  | { status: "verified"; flight: FlightInfo }
  | { status: "manual"; reason: "not_published" | "unavailable" }
  | { status: "invalid" | "not_found" | "departing" | "cancelled" | "diverted" };

export type QuoteClass = {
  id: ClassId;
  name: string;
  vehicle: string;
  maxPassengers: number;
  amount: number;
  vatAmount: number;
};

export type Quote = {
  classes: QuoteClass[];
  routeKm?: number;
  routeMinutes?: number;
  path?: Array<{ lat: number; lng: number }>;
  includedKm?: number;
  freeWaitMinutes: number;
  freeCancellationHours: number;
  earliestPickup: { date: string; time: string };
  payOnline: boolean;
  pickupIsAirport: boolean;
  hours?: { min: number; max: number };
};

export type BookingRecord = {
  id: string;
  status: string;
  email: string;
  amount: number;
  payOnline: boolean;
  paymentUrl?: string;
};

export const DRAFT_KEY = "tat.chauffeur.draft";

export const emptyForm = (): BookingFormState => ({
  service: "transfer",
  pickup: { address: "" },
  dropoff: { address: "" },
  date: "",
  time: "",
  hours: 2,
  classId: "",
  flightNumber: "",
  pickupMethod: "flight",
  bufferMinutes: 15,
  landingTime: "",
  pickupSign: "",
  notes: "",
  costReference: "",
  name: "",
  email: "",
  phoneCountry: "NL",
  phone: "",
  company: "",
  bookFor: "myself",
  guestTitle: "Mr.",
  guestFirstName: "",
  guestLastName: "",
  guestEmail: "",
  guestPhoneCountry: "NL",
  guestPhone: "",
});
