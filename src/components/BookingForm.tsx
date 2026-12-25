import { useEffect, useMemo, useRef, useState } from "react";
import type { BookingApi } from "../hooks/useBooking";
import { useBookingDesktop } from "../hooks/useMedia";
import { BUFFERS } from "../lib/classes";
import { copy } from "../lib/copy";
import { mapsEnabled, searchAddresses, type PlaceSuggestion } from "../lib/maps";
import { AIRPORT_META, pickupAirportFromPlace } from "../lib/airports";
import { formatCompactDate, formatLongDate } from "../lib/time";
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleDotIcon,
  ClockIcon,
  HourglassIcon,
  InfoIcon,
  LoaderIcon,
  MapPinIcon,
  NavigationIcon,
  PlaneIcon,
  XIcon,
} from "./Icons";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function BookingForm({ booking, onSearch }: { booking: BookingApi; onSearch: () => void }) {
  const { form, issues } = booking;
  const hourly = form.service === "hourly";
  const airport = !!booking.pickupAirport;
  const desktop = useBookingDesktop();
  const [focus, setFocus] = useState<"pickup" | "dropoff" | "date" | "time" | null>(null);
  const [dateOpen, setDateOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const today = useMemo(() => startOfDay(new Date()), []);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const dateRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: PointerEvent) => {
      const path = e.composedPath();
      if (!path.includes(dateRef.current as EventTarget)) setDateOpen(false);
      if (!path.includes(timeRef.current as EventTarget)) setTimeOpen(false);
    };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, []);

  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const startWeekday = (first.getDay() + 6) % 7;
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const cells: Array<number | null> = Array.from({ length: startWeekday }, () => null);
    for (let d = 1; d <= count; d++) cells.push(d);
    return cells;
  }, [month]);

  const canPrev = month > new Date(today.getFullYear(), today.getMonth(), 1);
  const expanded = !!focus;

  return (
    <div className="booking-panel relative z-30 mx-auto w-full max-w-[1320px] px-gutter sm:pb-[clamp(20px,4svh,40px)] lg:pb-[clamp(28px,5.8svh,76px)]">
      <div className="flex justify-center max-lg:hidden">
        <ServiceToggle booking={booking} desktop />
      </div>

      <form
        className="relative mt-4 rounded-[28px] bg-card p-3 text-foreground shadow-[0_6px_32px_rgb(35_26_15/0.07)] dark:bg-secondary lg:mt-5 lg:p-4"
        data-expanded={expanded ? "" : undefined}
        onSubmit={(e) => {
          e.preventDefault();
          onSearch();
        }}
        onFocus={(e) => {
          const id = (e.target as HTMLElement).id;
          if (id === "chauffeur-pickup") setFocus("pickup");
          else if (id === "chauffeur-dropoff") setFocus("dropoff");
          else if (id === "chauffeur-date") setFocus("date");
          else if (id === "chauffeur-pickupTime") setFocus("time");
        }}
        onBlur={(e) => {
          const next = e.relatedTarget as Node | null;
          if (next && (dateRef.current?.contains(next) || timeRef.current?.contains(next))) return;
          const id = (e.target as HTMLElement).id;
          if (id === "chauffeur-pickup" || id === "chauffeur-dropoff" || id === "chauffeur-date" || id === "chauffeur-pickupTime") {
            setFocus(null);
          }
        }}
      >
        <div className="mb-1 flex justify-center lg:hidden">
          <ServiceToggle booking={booking} />
        </div>

        {(focus === "pickup" || focus === "dropoff") && !form[focus].address && (
          <div key="place-prompt" className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[21rem] flex-col items-center justify-center gap-4 px-6 text-center lg:flex">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
              {focus === "pickup" ? <MapPinIcon className="h-6 w-6" /> : <NavigationIcon className="h-6 w-6" />}
            </span>
            <p className="m-0 text-balance text-2xl font-medium tracking-tight text-muted-foreground">
              {focus === "pickup" ? copy.pickupPrompt : copy.dropoffPrompt}
            </p>
          </div>
        )}

        <div key="search-fields" className="flex flex-col lg:flex-row lg:flex-wrap lg:items-center">
          <div className={`search-field search-pickup ${airport ? "lg:flex-1 xl:flex-[1.3]" : "lg:flex-[1.3]"}`}>
            <CircleDotIcon />
            <PlaceField
              booking={booking}
              which="pickup"
              label={copy.pickup}
              placeholder={desktop ? copy.placeholder : copy.pickup}
              onFocus={() => setFocus("pickup")}
              onBlur={() => setFocus(null)}
              onSelected={() => document.getElementById(hourly || form.dropoff.address ? "chauffeur-date" : "chauffeur-dropoff")?.focus()}
            />
          </div>

          <Divider />

          {hourly ? (
            <div className="search-field lg:flex-[1.3]">
              <HourglassIcon />
              <div className="relative">
                <label htmlFor="chauffeur-hours" className="block text-[13px] font-semibold">
                  {copy.duration}
                </label>
                <div className="relative">
                  <select
                    id="chauffeur-hours"
                    className="h-[22px] w-full appearance-none truncate bg-transparent pe-6 text-base leading-[22px] outline-none"
                    value={form.hours}
                    onChange={(e) => booking.update("hours", Number(e.target.value))}
                  >
                    {booking.hourOptions.map((h) => (
                      <option key={h} value={h}>
                        {copy.hoursKm(h, h * 40)}
                      </option>
                    ))}
                  </select>
                  <ChevronDownIcon className="pointer-events-none absolute end-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                </div>
              </div>
            </div>
          ) : (
            <div className={`search-field ${airport ? "lg:flex-1 xl:flex-[1.3]" : "lg:flex-[1.3]"}`}>
              <MapPinIcon />
              <PlaceField
                booking={booking}
                which="dropoff"
                label={copy.dropoff}
                placeholder={desktop ? copy.placeholder : copy.dropoff}
                onFocus={() => setFocus("dropoff")}
                onBlur={() => setFocus(null)}
                onSelected={() => document.getElementById("chauffeur-date")?.focus()}
              />
            </div>
          )}

          <Divider />

          <div className={`search-schedule grid lg:contents ${airport ? "grid-cols-1" : "grid-cols-[1fr_auto_1fr]"}`}>
            <div className={`search-field ${airport ? "lg:flex-[1.1] xl:flex-1" : "lg:flex-1"}`} ref={dateRef}>
              <CalendarDaysIcon />
              <div className="relative">
                <label htmlFor="chauffeur-date" className="block text-[13px] font-semibold">
                  {copy.date}
                </label>
                <button
                  id="chauffeur-date"
                  type="button"
                  aria-haspopup="dialog"
                  aria-expanded={dateOpen}
                  className={`block h-[22px] w-full truncate bg-transparent text-start text-base leading-[22px] !shadow-none !outline-none !ring-0 ${form.date ? "text-foreground" : "text-muted-foreground"}`}
                  onClick={() => {
                    setFocus("date");
                    setDateOpen((v) => !v);
                    setTimeOpen(false);
                  }}
                >
                  {form.date
                    ? !desktop || airport
                      ? formatCompactDate(form.date)
                      : formatLongDate(form.date)
                    : desktop
                      ? copy.selectDate
                      : copy.date}
                </button>
                {issues.date && <Issue text={issues.date} />}
                {dateOpen && (
                  <div
                    role="dialog"
                    className="absolute -start-10 top-[calc(100%+14px)] z-50 w-[19rem] max-w-[calc(100vw-4rem)] rounded-xl border border-border bg-popover p-3 text-foreground shadow-lg sm:start-0"
                  >
                    <div className="flex items-center justify-between pb-2">
                      <button
                        type="button"
                        tabIndex={-1}
                        disabled={!canPrev}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-border disabled:opacity-30"
                        onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
                      >
                        <ChevronLeftIcon className="h-4 w-4" />
                      </button>
                      <span className="text-sm font-medium capitalize">
                        {month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
                      </span>
                      <button
                        type="button"
                        tabIndex={-1}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-border"
                        onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
                      >
                        <ChevronRightIcon className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-7 border-t border-border pt-2 text-center text-xs text-muted-foreground">
                      {WEEKDAYS.map((d) => (
                        <span key={d} className="py-1.5">
                          {d}
                        </span>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 text-center text-sm">
                      {days.map((day, i) => {
                        if (!day) return <span key={`e-${i}`} />;
                        const current = new Date(month.getFullYear(), month.getMonth(), day);
                        const iso = isoDate(current);
                        const disabled = current < today || (booking.earliest && iso < booking.earliest.date);
                        const selected = form.date === iso;
                        return (
                          <button
                            key={day}
                            type="button"
                            tabIndex={-1}
                            disabled={!!disabled}
                            className={`mx-auto flex h-9 w-full max-w-9 items-center justify-center rounded-full transition-colors hover:bg-accent disabled:text-muted-foreground/50 disabled:line-through disabled:hover:bg-transparent ${selected ? "bg-primary text-primary-foreground hover:bg-primary" : ""}`}
                            onPointerDown={(e) => {
                              if (disabled) return;
                              e.preventDefault();
                              e.stopPropagation();
                              booking.update("date", iso);
                              setDateOpen(false);
                              document.getElementById("chauffeur-pickupTime")?.focus();
                            }}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <Divider vertical className={airport ? "max-lg:hidden" : undefined} />
            {airport && <Divider className="lg:hidden" />}

            <div className={`search-field ${airport ? "lg:flex-[2.1] xl:flex-[1.7]" : "lg:flex-1"}`} ref={timeRef}>
              <ClockIcon />
              <div className="relative">
                <label htmlFor="chauffeur-pickupTime" className="block text-[13px] font-semibold">
                  {airport ? copy.pickupTime : copy.time}
                </label>
                <button
                  id="chauffeur-pickupTime"
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={timeOpen}
                  className={`flex h-[22px] w-full items-center justify-between gap-2 bg-transparent text-start text-base leading-[22px] !shadow-none !outline-none !ring-0 ${
                    booking.flightMode || form.time ? "text-foreground" : "text-muted-foreground"
                  }`}
                  onClick={() => {
                    setFocus("time");
                    setTimeOpen((v) => !v);
                    setDateOpen(false);
                  }}
                >
                  <span className="truncate">
                    {booking.flightMode
                      ? copy.buffer(form.bufferMinutes)
                      : form.time || (desktop ? copy.selectTime : copy.time)}
                  </span>
                </button>
                {issues.pickupTime && <Issue text={issues.pickupTime} />}
                {timeOpen && (
                  <div
                    className="absolute end-0 top-[calc(100%+14px)] z-50 flex max-h-72 w-full min-w-[9rem] flex-col rounded-xl border border-border bg-popover p-1.5 text-foreground shadow-lg"
                  >
                    {airport && (
                      <div className="mb-1 flex rounded-full bg-muted p-1">
                        {(["flight", "time"] as const).map((method) => (
                          <button
                            key={method}
                            type="button"
                            className={`flex-1 rounded-full px-3 py-1.5 text-sm ${form.pickupMethod === method ? "bg-primary text-primary-foreground" : ""}`}
                            onClick={() => booking.update("pickupMethod", method)}
                          >
                            {method === "flight" ? copy.byFlight : copy.byTime}
                          </button>
                        ))}
                      </div>
                    )}
                    <ul role="listbox" className="relative min-h-0 overflow-y-auto overscroll-contain">
                      {(booking.flightMode ? BUFFERS.map(String) : booking.timeOptions).map((value) => (
                        <li key={value} role="option" aria-selected={booking.flightMode ? String(form.bufferMinutes) === value : form.time === value}>
                          <button
                            type="button"
                            tabIndex={-1}
                            className={`w-full rounded-lg px-3 py-2 text-start font-mono text-sm transition-colors hover:bg-accent ${
                              (booking.flightMode ? String(form.bufferMinutes) === value : form.time === value) ? "bg-accent" : ""
                            }`}
                            onPointerDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (booking.flightMode) booking.update("bufferMinutes", Number(value));
                              else booking.update("time", value);
                              setTimeOpen(false);
                            }}
                          >
                            {booking.flightMode ? copy.buffer(value) : value}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {booking.airportTrip && <Divider className="col-span-full" />}
            {booking.airportTrip && (
              <div className={`search-field col-span-full ${airport ? "lg:flex-[1.2] xl:flex-[1.15]" : "lg:flex-[1.15]"}`}>
                <PlaneIcon />
                <div className="relative">
                  <label htmlFor="chauffeur-flightNumber" className="block text-[13px] font-semibold">
                    {copy.flightNumber}
                  </label>
                  <div className="relative">
                    <input
                      id="chauffeur-flightNumber"
                      type="text"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      placeholder={
                        desktop
                          ? booking.pickupAirport && booking.pickupAirport !== "AMS"
                            ? copy.flightOrRegistration
                            : copy.flightPlaceholder
                          : copy.flightNumber
                      }
                      value={form.flightNumber}
                      onChange={(e) => booking.update("flightNumber", e.target.value.toUpperCase())}
                      className="h-[22px] w-full bg-transparent pe-12 text-base leading-[22px] outline-none placeholder:text-muted-foreground"
                    />
                    <span className="absolute inset-y-0 end-0 flex items-center gap-1.5">
                      {booking.flightCheck?.status === "loading" && <LoaderIcon className="h-4 w-4 animate-spin text-muted-foreground" />}
                      {booking.flightCheck?.status === "verified" && <CheckIcon aria-label={copy.flightVerified} className="h-4 w-4 text-success" />}
                      {form.flightNumber && (
                        <button type="button" aria-label={copy.clearFlight} onClick={() => booking.update("flightNumber", "")}>
                          <XIcon className="h-4 w-4 text-muted-foreground" />
                        </button>
                      )}
                    </span>
                  </div>
                  {issues.flightNumber && <Issue text={issues.flightNumber} />}
                </div>
              </div>
            )}
          </div>

          <FlightNotes booking={booking} />

          <button
            className="mt-2 inline-flex h-[52px] shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-primary px-6 font-sans text-[15px] font-semibold leading-none text-primary-foreground transition-[color,background-color,border-color,transform] hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 lg:mt-0 lg:h-[62px] lg:rounded-md lg:px-7 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0"
            type="submit"
            disabled={booking.busy}
          >
            <span>{copy.submit}</span>
            <ArrowRightIcon />
          </button>
        </div>
        {booking.error && (
          <p role="alert" className="m-0 mt-4 flex items-center gap-2 text-sm text-destructive">
            {booking.error}
          </p>
        )}
      </form>
    </div>
  );
}

function FlightNotes({ booking }: { booking: BookingApi }) {
  const { form, flightCheck, flightMode, pickupAirport, landing, when } = booking;
  if (!pickupAirport && !booking.flightNumberOnlyTrip) return null;
  const verified = flightCheck?.status === "verified" ? flightCheck.flight : null;
  const manual = flightCheck?.status === "manual" ? flightCheck : null;
  const notes = [
    booking.flightNumberOnlyTrip && copy.noteLocation,
    manual && (manual.reason === "not_published" || manual.reason === "unavailable") && copy[manual.reason === "not_published" ? "manualNotPublished" : "manualUnavailable"],
    flightMode && (manual ? copy.noteManualArrival : copy.noteArrival),
    !flightMode && verified && copy.noteFixed,
    !flightMode && manual && copy.noteManualFixed,
  ].filter(Boolean) as string[];
  const showTime = flightMode ? (landing ? when.time : "") : verified || manual ? form.time : "";
  const showCard = !!pickupAirport && (!!verified || (!!manual && flightMode && !!landing));
  if (!notes.length && !showTime && !showCard && !booking.airportFreeWaitMinutes) return null;
  const airportId = pickupAirport ? pickupAirportFromPlace(form.pickup, !mapsEnabled()) : undefined;
  const airportMeta = airportId ? AIRPORT_META[airportId] : undefined;
  return (
    <div className="flex flex-col gap-3 pb-3 pt-1 lg:order-last lg:mt-3 lg:grid lg:basis-full lg:grid-cols-2 lg:items-center lg:gap-x-10 lg:border-t lg:border-hairline lg:px-3 lg:pb-0 lg:pt-4 lg:dark:border-border">
      <div className="flex flex-col gap-2.5">
        {showTime && (
          <div className="px-2 lg:px-0">
            <p className="m-0 text-sm text-muted-foreground">{flightMode ? copy.estimatedPickup : copy.pickupTime}</p>
            <p className="m-0 text-[2rem] font-semibold leading-tight tracking-tight tabular-nums">
              {showTime}
              {when.date !== form.date && when.date && (
                <span className="ms-2 text-base font-normal tracking-normal text-muted-foreground">
                  {formatCompactDate(when.date)}
                </span>
              )}
            </p>
          </div>
        )}
        {notes.map((note) => (
          <p key={note} className="m-0 flex items-start gap-2 px-2 text-sm leading-snug text-muted-foreground lg:px-0">
            <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
            {note}
          </p>
        ))}
        {flightMode && manual && (
          <div className="mx-2 flex items-center justify-between gap-4 rounded-md border border-border px-3 py-2 lg:mx-0">
            <label htmlFor="chauffeur-landingTime" className="text-sm font-medium">
              {copy.landingTime}
            </label>
            <div className="shrink-0">
              <select
                id="chauffeur-landingTime"
                value={form.landingTime}
                onChange={(e) => booking.update("landingTime", e.target.value)}
                className="bg-transparent text-base outline-none"
              >
                <option value="">{copy.selectTime}</option>
                {booking.landingSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              {booking.issues.landingTime && <Issue text={booking.issues.landingTime} />}
            </div>
          </div>
        )}
        {booking.airportFreeWaitMinutes > 0 && (
          <p className="m-0 flex items-start gap-2 px-2 text-sm leading-snug text-muted-foreground lg:px-0">
            <ClockIcon className="mt-0.5 h-4 w-4 shrink-0" />
            {copy.freeWait(booking.airportFreeWaitMinutes)}
          </p>
        )}
      </div>
      {showCard && airportMeta && (
        <FlightCard
          flightName={verified?.flightName ?? form.flightNumber.trim().toUpperCase()}
          from={{ city: verified?.origin?.city, iata: verified?.origin?.iata }}
          to={{
            city: airportMeta.city,
            iata: airportMeta.iata,
            time: landing?.time,
            scheduledTime: verified ? verified.scheduledLanding.slice(11, 16) : undefined,
            terminal: verified?.terminal,
            dayOffset: landing && form.date && landing.date > form.date ? 1 : 0,
          }}
        />
      )}
    </div>
  );
}

function FlightCard({
  flightName,
  from,
  to,
}: {
  flightName: string;
  from: { city?: string; iata?: string };
  to: { city?: string; iata?: string; time?: string; scheduledTime?: string; terminal?: string; dayOffset?: number };
}) {
  return (
    <div className="mx-2 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-lg bg-muted px-5 py-4 lg:mx-0 [mask:radial-gradient(circle_10px_at_50%_0,transparent_9.5px,black_10px)_top/100%_51%_no-repeat,radial-gradient(circle_10px_at_50%_100%,transparent_9.5px,black_10px)_bottom/100%_51%_no-repeat]">
      <FlightEnd end={from} align="start" />
      <div className="flex flex-col items-center gap-1 text-muted-foreground">
        <span className="text-xs font-medium tracking-wide">{flightName}</span>
        <span className="flex items-center gap-1.5">
          <span className="h-px w-5 bg-current opacity-40 sm:w-8" />
          <PlaneIcon aria-hidden="true" className="h-4 w-4 rotate-45 text-foreground rtl:-scale-x-100" strokeWidth={1.75} />
          <span className="relative h-px w-5 bg-current opacity-40 after:absolute after:right-0 after:top-1/2 after:size-1.5 after:-translate-y-1/2 after:rotate-45 after:border-r after:border-t after:border-current after:content-[''] rtl:-scale-x-100 sm:w-8" />
        </span>
      </div>
      <FlightEnd end={to} align="end" />
    </div>
  );
}

function FlightEnd({
  end,
  align,
}: {
  end: { city?: string; iata?: string; time?: string; scheduledTime?: string; terminal?: string; dayOffset?: number };
  align: "start" | "end";
}) {
  const code = [end.iata, end.terminal && `T${end.terminal}`].filter(Boolean).join(" · ");
  return (
    <div className={`flex min-w-0 flex-col gap-0.5 ${align === "end" ? "items-end text-end" : ""}`}>
      <span className="truncate text-sm text-muted-foreground">{end.city ?? "\u00A0"}</span>
      <span className="text-2xl font-medium tabular-nums leading-8">
        {end.scheduledTime && end.scheduledTime !== end.time && (
          <s className="me-1.5 text-sm font-normal text-muted-foreground">{end.scheduledTime}</s>
        )}
        {end.time ?? "-"}
        {!!end.dayOffset && <sup className="ms-0.5 text-xs font-normal text-muted-foreground">+{end.dayOffset}</sup>}
      </span>
      {code && <span className="text-xs font-medium text-muted-foreground">{code}</span>}
    </div>
  );
}

function PlaceField({
  booking,
  which,
  label,
  placeholder,
  onFocus,
  onBlur,
  onSelected,
}: {
  booking: BookingApi;
  which: "pickup" | "dropoff";
  label: string;
  placeholder: string;
  onFocus: () => void;
  onBlur: () => void;
  onSelected: () => void;
}) {
  const value = booking.form[which];
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<PlaceSuggestion[]>([]);
  const [locError, setLocError] = useState<"denied" | "unavailable" | null>(null);
  const [locating, setLocating] = useState(false);
  const selected = value.lat != null || (!mapsEnabled() && !!value.address.trim());

  useEffect(() => {
    if (!open || !value.address.trim() || selected) {
      setItems([]);
      return;
    }
    const timer = window.setTimeout(() => {
      searchAddresses(value.address)
        .then(setItems)
        .catch(() => setItems([]));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [open, value.address, selected]);

  return (
    <div className="group/place relative [&_label]:!translate-y-0 [&_label]:!text-[13px] [&_label]:!font-sans [&_label]:!font-semibold [&_label]:!text-foreground">
      <div className="relative flex items-center">
        <div className="relative min-w-0 flex-1">
          <input
            type="text"
            className="peer flex h-[22px] w-full rounded-none border-0 border-input bg-transparent p-0 font-sans text-base leading-[22px] shadow-none transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-0 md:text-base"
            autoComplete="off"
            id={`chauffeur-${which}`}
            placeholder={placeholder}
            value={value.address}
            onFocus={() => {
              setOpen(true);
              onFocus();
            }}
            onBlur={() => {
              window.setTimeout(() => setOpen(false), 150);
              onBlur();
            }}
            onChange={(e) => booking.setAddress(which, e.target.value)}
          />
          <label className="pointer-events-none absolute start-3 top-1/2 z-10 origin-left -translate-y-1/2 font-mono text-xs font-medium text-muted-foreground" htmlFor={`chauffeur-${which}`}>
            {label}
          </label>
        </div>
        {value.address && (
          <button
            type="button"
            className="search-locate grid size-10 shrink-0 items-center justify-items-end text-muted-foreground"
            aria-label={copy.clearAddress}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => booking.setAddress(which, "")}
          >
            <XIcon className="h-4 w-4" />
          </button>
        )}
        {which === "pickup" && (
          <button
            type="button"
            className={`search-locate grid size-10 shrink-0 items-center justify-items-end text-muted-foreground transition-colors hover:text-foreground ${selected ? "hidden group-focus-within/place:grid" : ""}`}
            aria-label={copy.useLocation}
            title={copy.useLocation}
            disabled={locating}
            onMouseDown={(e) => e.preventDefault()}
            onClick={async () => {
              setLocating(true);
              setLocError(null);
              try {
                await booking.fillCurrentLocation("pickup");
              } catch (err) {
                setLocError((err as { code?: number }).code === 1 ? "denied" : "unavailable");
              } finally {
                setLocating(false);
              }
            }}
          >
            {locating ? <LoaderIcon className="h-4 w-4 animate-spin" /> : <NavigationIcon className="h-4 w-4 translate-y-px" />}
          </button>
        )}
      </div>
      {open && items.length > 0 && (
        <ul className="absolute start-0 top-[calc(100%+8px)] z-50 max-h-72 w-full min-w-[16rem] overflow-y-auto rounded-xl border border-border bg-popover p-1.5 shadow-lg">
          {items.map((item) => (
            <li key={item.placeId}>
              <button
                type="button"
                className="w-full rounded-lg px-3 py-2 text-start hover:bg-accent"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  booking.setAddress(which, item.formattedAddress || item.displayName);
                  void booking.selectPlace(which, item).then(onSelected);
                  setOpen(false);
                }}
              >
                <span className="block text-sm font-medium">{item.mainText || item.displayName}</span>
                {item.secondaryText && <span className="block text-xs text-muted-foreground">{item.secondaryText}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {booking.issues[which] && <Issue text={booking.issues[which]!} />}
      {locError && (
        <p role="alert" className="m-0 mt-1.5 text-[13px] leading-4 text-destructive">
          {locError === "denied" ? copy.locationDenied : copy.locationUnavailable}
        </p>
      )}
    </div>
  );
}

function Issue({ text }: { text: string }) {
  return (
    <p role="alert" className="m-0 mt-1 text-[13px] font-medium">
      {text}
    </p>
  );
}

function Divider({ vertical = false, className = "" }: { vertical?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`shrink-0 border-hairline dark:border-border lg:h-12 lg:border-s ${vertical ? "my-auto h-11 border-s" : "mx-2 border-t lg:mx-0 lg:border-t-0"} ${className}`}
    />
  );
}

function ServiceToggle({ booking, desktop = false }: { booking: BookingApi; desktop?: boolean }) {
  const service = booking.form.service;
  return (
    <div className="relative">
      <div
        role="radiogroup"
        aria-label={copy.service}
        className={`flex rounded-full p-1 ${desktop ? "border border-card/70 bg-card/70 shadow-sm dark:border-secondary dark:bg-secondary" : "w-full bg-muted dark:bg-background/50"}`}
      >
        {(["transfer", "hourly"] as const).map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={service === id}
            className={`min-w-[6.75rem] flex-1 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition-colors lg:min-w-[7.5rem] lg:py-2.5 lg:text-[15px] ${
              service === id
                ? "bg-primary text-primary-foreground shadow-sm"
                : desktop
                  ? "hover:bg-card dark:hover:bg-border"
                  : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => booking.update("service", id)}
          >
            {id === "transfer" ? copy.oneWay : copy.hourly}
          </button>
        ))}
      </div>
    </div>
  );
}
