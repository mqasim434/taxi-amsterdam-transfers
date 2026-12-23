import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { lookupFlight, quoteTrip, requestBooking } from "../lib/api";
import { isAirportFromPlace, pickupAirportFromPlace } from "../lib/airports";
import { CLASSES, type ClassId } from "../lib/classes";
import { copy } from "../lib/copy";
import { computeRoute, loadGoogleMaps, mapsEnabled, mapsKey, resolvePlace, reverseGeocode, type PlaceSuggestion } from "../lib/maps";
import { defaultPhoneCountry, isValidPhone, toE164 } from "../lib/phone";
import {
  addMinutes,
  earliestPickup,
  LANDING_SLOTS,
  TIME_SLOTS,
} from "../lib/time";
import {
  DRAFT_KEY,
  emptyForm,
  type BookingFormState,
  type FlightCheck,
  type PlaceValue,
  type Quote,
} from "../lib/types";

const CONTACT_KEY = "tat.chauffeur.contact";
const CONTACT_FIELDS = ["name", "email", "phoneCountry", "phone", "company"] as const;
const BAD_FLIGHT = new Set(["invalid", "not_found", "departing", "cancelled", "diverted"]);

export type Issues = Partial<Record<string, string>>;

function hasCoords(place: PlaceValue) {
  return place.lat != null && place.lng != null;
}

function hasPlace(place: PlaceValue) {
  return !!place.address.trim() && (hasCoords(place) || !mapsEnabled());
}

function readContact() {
  try {
    const raw = JSON.parse(localStorage.getItem(CONTACT_KEY) ?? "{}") as Record<string, string>;
    return Object.fromEntries(CONTACT_FIELDS.filter((k) => typeof raw[k] === "string").map((k) => [k, raw[k]]));
  } catch {
    return {};
  }
}

function issueText(field: string, code: string) {
  const map: Record<string, string> = {
    "pickup.missing": copy.issues.pickupMissing,
    "pickup.invalid": copy.issues.pickupInvalid,
    "dropoff.missing": copy.issues.dropoffMissing,
    "dropoff.invalid": copy.issues.dropoffInvalid,
    "dropoff.same": copy.issues.dropoffSame,
    "date.missing": copy.issues.dateMissing,
    "pickupTime.missing": copy.issues.timeMissing,
    "pickupTime.unavailable": copy.issues.timeUnavailable,
    "name.missing": copy.issues.nameMissing,
    "email.missing": copy.issues.emailMissing,
    "email.invalid": copy.issues.emailInvalid,
    "phone.missing": copy.issues.phoneMissing,
    "phone.invalid": copy.issues.phoneInvalid,
    "guestFirstName.missing": copy.issues.guestFirst,
    "guestLastName.missing": copy.issues.guestLast,
    "guestEmail.invalid": copy.issues.guestEmail,
    "guestPhone.invalid": copy.issues.guestPhone,
    "flightNumber.invalid": copy.issues.flightInvalid,
    "flightNumber.missing": copy.issues.flightMissing,
    "flightNumber.not_found": copy.issues.flightNotFound,
    "flightNumber.departing": copy.issues.flightDeparting,
    "flightNumber.cancelled": copy.issues.flightCancelled,
    "flightNumber.diverted": copy.issues.flightDiverted,
    "landingTime.missing": copy.issues.landingMissing,
  };
  return map[`${field}.${code}`] ?? copy.issues.flightInvalid;
}

export function useBooking() {
  const [form, setForm] = useState<BookingFormState>(emptyForm);
  const [restored, setRestored] = useState(false);
  const [issues, setIssues] = useState<Issues>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [route, setRoute] = useState<{ km: number; minutes: number; path: Array<{ lat: number; lng: number }> } | null>(
    null,
  );
  const [flightCheck, setFlightCheck] = useState<FlightCheck | null>(null);
  const [staleTime, setStaleTime] = useState<string | null>(null);
  const formRef = useRef(form);
  formRef.current = form;

  useEffect(() => {
    try {
      const draft = sessionStorage.getItem(DRAFT_KEY);
      if (draft) setForm((prev) => ({ ...prev, ...JSON.parse(draft) }));
    } catch {
      /* ignore */
    }
    setForm((prev) => ({
      ...prev,
      phoneCountry: defaultPhoneCountry(),
      guestPhoneCountry: defaultPhoneCountry(),
      ...readContact(),
    }));
    setRestored(true);
    if (mapsKey()) loadGoogleMaps().catch((err) => console.error("[chauffeur] Maps init failed:", err));
  }, []);

  useEffect(() => {
    if (!restored) return;
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form));
  }, [form, restored]);

  const allowPlainAddress = !mapsEnabled();
  const pickupAirportId = pickupAirportFromPlace(form.pickup, allowPlainAddress);
  const airportTrip =
    isAirportFromPlace(form.pickup, allowPlainAddress) ||
    (form.service === "transfer" && isAirportFromPlace(form.dropoff, allowPlainAddress));
  const otherAirports = new Set([
    "ChIJ83Z5piPLxUcRAh853jZ_S-E",
    "ChIJD8ehowvbxkcROiMX95VI9Y4",
    "ChIJRbIRU3XBwEcRdGhp1vSmuM0",
    "ChIJARyCGOAtyEcRqwUephW_e3Q",
  ]);
  const flightNumberOnlyTrip =
    otherAirports.has(form.pickup.placeId ?? "") ||
    (form.service === "transfer" && otherAirports.has(form.dropoff.placeId ?? ""));
  const flightMode = !!pickupAirportId && form.pickupMethod === "flight";
  const flightNumber = airportTrip ? form.flightNumber.trim() : "";

  const landing = useMemo(() => {
    if (flightCheck?.status === "verified") {
      const stamp = flightCheck.flight.actualLanding ?? flightCheck.flight.estimatedLanding ?? flightCheck.flight.scheduledLanding;
      return { date: stamp.slice(0, 10), time: stamp.slice(11, 16) };
    }
    if (flightCheck?.status === "manual" && form.date && form.landingTime) {
      return { date: form.date, time: form.landingTime };
    }
    return null;
  }, [flightCheck, form.date, form.landingTime]);

  const when = useMemo(() => {
    if (!flightMode) return { date: form.date, time: form.time };
    if (!landing) return { date: form.date, time: "" };
    return addMinutes(landing.date, landing.time, form.bufferMinutes);
  }, [flightMode, form.date, form.time, form.bufferMinutes, landing]);

  useEffect(() => {
    if (!pickupAirportId || !form.date || flightNumber.length < 3) {
      setFlightCheck(null);
      return;
    }
    let cancelled = false;
    setFlightCheck({ status: "loading" });
    const timer = window.setTimeout(() => {
      lookupFlight({ flightNumber, date: form.date, placeId: form.pickup.placeId })
        .then((result) => {
          if (!cancelled) setFlightCheck(result);
        })
        .catch(() => {
          if (!cancelled) setFlightCheck({ status: "manual", reason: "unavailable" });
        });
    }, 600);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pickupAirportId, form.date, form.pickup.placeId, flightNumber]);

  useEffect(() => {
    if (form.service !== "transfer" || !hasCoords(form.pickup) || !hasCoords(form.dropoff)) {
      setRoute(null);
      return;
    }
    let cancelled = false;
    computeRoute(
      { lat: form.pickup.lat!, lng: form.pickup.lng! },
      { lat: form.dropoff.lat!, lng: form.dropoff.lng! },
    )
      .then((result) => {
        if (!cancelled) setRoute(result);
      })
      .catch(() => {
        if (!cancelled) setRoute(null);
      });
    return () => {
      cancelled = true;
    };
  }, [form.service, form.pickup.lat, form.pickup.lng, form.dropoff.lat, form.dropoff.lng]);

  const quotePayload = useMemo(() => {
    if (!hasPlace(form.pickup) || (form.service === "transfer" && !hasPlace(form.dropoff))) return null;
    return {
      service: form.service,
      pickup: {
        address: form.pickup.address.trim(),
        lat: form.pickup.lat,
        lng: form.pickup.lng,
        placeId: form.pickup.placeId,
      },
      dropoff:
        form.service === "transfer"
          ? {
              address: form.dropoff.address.trim(),
              lat: form.dropoff.lat,
              lng: form.dropoff.lng,
              placeId: form.dropoff.placeId,
            }
          : undefined,
      hours: form.service === "hourly" ? form.hours : undefined,
      date: when.date || undefined,
      pickupTime: when.time || undefined,
      routeKm: route?.km,
      routeMinutes: route?.minutes,
      path: route?.path,
    };
  }, [form, when, route]);

  useEffect(() => {
    if (!quotePayload) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    quoteTrip(quotePayload)
      .then((result) => {
        if (!cancelled) setQuote(result);
      })
      .catch(() => {
        if (!cancelled) setQuote(null);
      });
    return () => {
      cancelled = true;
    };
  }, [quotePayload]);

  const earliest = quote?.earliestPickup ?? earliestPickup();
  const timeOptions = earliest && form.date === earliest.date ? TIME_SLOTS.filter((t) => t >= earliest.time) : TIME_SLOTS;
  const classes = quote?.classes ?? null;
  const selectedClass = classes?.find((c) => c.id === form.classId) ?? classes?.[0] ?? null;
  const arrivalTime =
    route && when.time ? addMinutes(when.date || form.date, when.time, Math.round(route.minutes)).time : null;

  const update = useCallback(<K extends keyof BookingFormState>(key: K, value: BookingFormState[K]) => {
    setError(null);
    setIssues((prev) => {
      const next = { ...prev };
      delete next[key === "time" || key === "bufferMinutes" ? "pickupTime" : String(key)];
      if (key === "pickupMethod") {
        delete next.flightNumber;
        delete next.landingTime;
        delete next.pickupTime;
      }
      return next;
    });
    if (key === "date" || key === "time") setStaleTime(null);
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (earliest && next.date === earliest.date && next.time && next.time < earliest.time) next.time = "";
      return next;
    });
  }, [earliest]);

  const setAddress = (which: "pickup" | "dropoff", address: string) => {
    setError(null);
    setForm((prev) => ({ ...prev, [which]: { address } }));
  };

  const selectPlace = async (which: "pickup" | "dropoff", suggestion: PlaceSuggestion) => {
    try {
      const place = await resolvePlace(suggestion.placeId, suggestion.formattedAddress || suggestion.displayName);
      setForm((prev) =>
        prev[which].address === (suggestion.formattedAddress || suggestion.displayName) || prev[which].address === place.address
          ? { ...prev, [which]: place }
          : { ...prev, [which]: place },
      );
      setIssues((prev) => {
        const next = { ...prev };
        delete next[which];
        return next;
      });
    } catch (err) {
      console.error("[chauffeur] place details failed:", err);
    }
  };

  const fillCurrentLocation = async (which: "pickup" | "dropoff") => {
    const current = form[which].address;
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      if (!navigator.geolocation) reject(Object.assign(new Error("unsupported"), { code: 2 }));
      else navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
    });
    const place = await reverseGeocode(position.coords.latitude, position.coords.longitude);
    setError(null);
    setForm((prev) => (prev[which].address === current ? { ...prev, [which]: place } : prev));
  };

  const validateSearch = () => {
    const next: Issues = {};
    if (!form.pickup.address.trim()) next.pickup = "missing";
    else if (!hasPlace(form.pickup)) next.pickup = "invalid";
    if (form.service === "transfer") {
      if (!form.dropoff.address.trim()) next.dropoff = "missing";
      else if (!hasPlace(form.dropoff)) next.dropoff = "invalid";
      else if (
        form.pickup.placeId &&
        form.dropoff.placeId &&
        form.pickup.placeId === form.dropoff.placeId
      )
        next.dropoff = "same";
      else if (form.pickup.address.trim() === form.dropoff.address.trim()) next.dropoff = "same";
    }
    if (!form.date) next.date = "missing";
    if (pickupAirportId) {
      if (flightMode && !form.date) next.date = "missing";
      if (!flightMode && !form.time) next.pickupTime = "missing";
      if (flightMode && !flightNumber) next.flightNumber = "missing";
      else if (flightCheck?.status === "loading") {
        /* wait */
      } else if (flightNumber && (!flightCheck || BAD_FLIGHT.has(flightCheck.status))) {
        next.flightNumber =
          flightCheck && BAD_FLIGHT.has(flightCheck.status) ? flightCheck.status : "invalid";
      }
      if (flightMode && flightCheck?.status === "manual" && !form.landingTime) next.landingTime = "missing";
    } else if (!form.time) next.pickupTime = "missing";
    if (when.time && earliest && when.date === earliest.date && when.time < earliest.time) next.pickupTime = "unavailable";
    const mapped = Object.fromEntries(Object.entries(next).map(([k, v]) => [k, issueText(k, v!)]));
    setIssues(mapped);
    const first = ["pickup", "dropoff", "date", "pickupTime", "flightNumber", "landingTime"].find((k) => mapped[k]);
    if (first) {
      window.setTimeout(() => document.getElementById(`chauffeur-${first === "pickupTime" ? "pickupTime" : first}`)?.focus(), 0);
      return false;
    }
    return flightCheck?.status !== "loading";
  };

  const search = async () => {
    setError(null);
    if (!validateSearch()) return false;
    setBusy(true);
    try {
      const payload = quotePayload;
      if (!payload) return false;
      const result = await quoteTrip(payload);
      setQuote(result);
      if (flightMode && result.earliestPickup && when.time && when.date === result.earliestPickup.date && when.time < result.earliestPickup.time) {
        setIssues({ pickupTime: copy.issues.timeUnavailable });
        return false;
      }
      if (!flightMode && form.time && result.earliestPickup && form.date === result.earliestPickup.date && form.time < result.earliestPickup.time) {
        setStaleTime(form.time);
        setForm((prev) => ({ ...prev, time: result.earliestPickup.time, date: result.earliestPickup.date }));
        return false;
      }
      if (!form.classId && result.classes[0]) setForm((prev) => ({ ...prev, classId: result.classes[0].id }));
      return true;
    } catch (err) {
      const fields = (err as { fields?: Record<string, string> }).fields;
      if (fields) {
        setIssues(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, issueText(k, v)])));
      } else {
        setError(copy.submitError);
      }
      return false;
    } finally {
      setBusy(false);
    }
  };

  const chooseClass = () => {
    if (selectedClass) return true;
    setError(copy.pricePending);
    return false;
  };

  const validateDetails = () => {
    const next: Issues = {};
    if (!form.name.trim()) next.name = copy.issues.nameMissing;
    if (!form.email.trim()) next.email = copy.issues.emailMissing;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = copy.issues.emailInvalid;
    if (!form.phone.trim()) next.phone = copy.issues.phoneMissing;
    else if (!isValidPhone(form.phoneCountry, form.phone)) next.phone = copy.issues.phoneInvalid;
    if (form.bookFor === "guest") {
      if (!form.guestFirstName.trim()) next.guestFirstName = copy.issues.guestFirst;
      if (!form.guestLastName.trim()) next.guestLastName = copy.issues.guestLast;
      if (form.guestEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.guestEmail.trim())) next.guestEmail = copy.issues.guestEmail;
      if (form.guestPhone.trim() && !isValidPhone(form.guestPhoneCountry, form.guestPhone)) next.guestPhone = copy.issues.guestPhone;
    }
    setIssues(next);
    const first = Object.keys(next)[0];
    if (first) {
      window.setTimeout(() => document.getElementById(`chauffeur-${first}`)?.focus(), 0);
      return false;
    }
    return true;
  };

  const bookingPayload = (validateOnly: boolean) => {
    if (!quotePayload || !quote || !selectedClass) return null;
    return {
      ...quotePayload,
      date: when.date,
      pickupTime: when.time,
      requestId: crypto.randomUUID(),
      expectedAmount: selectedClass.amount,
      payOnline: quote.payOnline,
      classId: selectedClass.id,
      flightNumber: flightNumber || undefined,
      airportPickup: pickupAirportId
        ? {
            method: form.pickupMethod,
            flightDate: form.date,
            bufferMinutes: flightMode ? form.bufferMinutes : undefined,
            scheduledLanding: flightMode && flightCheck?.status === "manual" ? form.landingTime : undefined,
          }
        : undefined,
      pickupSign: form.pickupSign.trim() || undefined,
      notes: form.notes.trim() || undefined,
      costReference: form.costReference.trim() || undefined,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: toE164(form.phoneCountry, form.phone) ?? form.phone.trim(),
      company: form.company.trim() || undefined,
      guest:
        form.bookFor === "guest"
          ? {
              title: form.guestTitle,
              firstName: form.guestFirstName.trim(),
              lastName: form.guestLastName.trim(),
              email: form.guestEmail.trim() || undefined,
              phone: toE164(form.guestPhoneCountry, form.guestPhone) ?? undefined,
            }
          : undefined,
      validateOnly,
    };
  };

  const checkDetails = async () => {
    setError(null);
    if (!validateDetails()) return false;
    const payload = bookingPayload(true);
    if (!payload) {
      setError(copy.pricePending);
      return false;
    }
    setBusy(true);
    try {
      const result = await requestBooking(payload);
      if (result.type === "too_soon") {
        if (flightMode) {
          setIssues({ pickupTime: copy.issues.timeUnavailable });
          return false;
        }
        setStaleTime(form.time);
        return true;
      }
      return true;
    } catch {
      setError(copy.submitError);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (staleTime) return;
    const payload = bookingPayload(false);
    if (!payload) {
      setError(copy.pricePending);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await requestBooking(payload);
      if (result.type === "payment_required" && result.url) {
        window.location.assign(result.url);
        return;
      }
      if ((result.type === "success" || result.type === "processing") && result.id) {
        localStorage.setItem(
          CONTACT_KEY,
          JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            phoneCountry: form.phoneCountry,
            phone: form.phone.trim(),
            company: form.company.trim(),
          }),
        );
        sessionStorage.removeItem(DRAFT_KEY);
        window.location.assign(`/chauffeur/success?id=${result.id}`);
        return;
      }
      if (result.type === "too_soon") {
        setStaleTime(form.time);
        setSubmitting(false);
        return;
      }
      if (result.type === "price_changed" && result.amount != null) {
        setError(copy.priceChanged(`€${result.amount}`));
      } else {
        setError(copy.modeChanged);
      }
      setSubmitting(false);
    } catch {
      setError(copy.submitError);
      setSubmitting(false);
    }
  };

  return {
    restored,
    form,
    update,
    setAddress,
    selectPlace,
    fillCurrentLocation,
    selectClass: (id: ClassId) => update("classId", id),
    classes,
    unpricedClasses: CLASSES,
    selectedClass,
    price: selectedClass?.amount ?? null,
    airportTrip,
    flightNumberOnlyTrip,
    flightNumber,
    pickupAirport: pickupAirportId,
    flightMode,
    flightCheck,
    when,
    landing,
    airportFreeWaitMinutes: pickupAirportId && form.service === "transfer" ? 60 : 0,
    quote,
    payOnline: quote?.payOnline ?? null,
    route,
    arrivalTime,
    earliest,
    timeOptions,
    landingSlots: LANDING_SLOTS,
    hourOptions: Array.from({ length: 23 }, (_, i) => i + 2),
    staleTime,
    confirmTime: () => setStaleTime(null),
    error,
    setError,
    issues,
    busy,
    submitting,
    fieldId: (field: string) => `chauffeur-${field}`,
    search,
    chooseClass,
    checkDetails,
    submit,
  };
}

export type BookingApi = ReturnType<typeof useBooking>;
