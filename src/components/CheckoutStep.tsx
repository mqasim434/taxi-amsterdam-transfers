import type { BookingApi } from "../hooks/useBooking";
import { money, VAT_RATE } from "../lib/classes";
import { copy } from "../lib/copy";
import { formatNational } from "../lib/phone";
import { formatLongDate } from "../lib/time";
import { CircleAlertIcon, CreditCardIcon, LoaderIcon } from "./Icons";
import {
  BookingAside,
  BookingLayout,
  Crumbs,
  LegalNote,
  MobileBar,
  PriceCard,
  PrimaryButton,
  type BookingStep,
} from "./BookingChrome";

export function CheckoutStep({ booking, onStep }: { booking: BookingApi; onStep: (step: BookingStep | "search") => void }) {
  const { form, selectedClass, quote, route, arrivalTime, submitting, error, staleTime } = booking;
  const hourly = form.service === "hourly";
  const amount = selectedClass?.amount ?? 0;
  const fare = amount - (selectedClass?.vatAmount ?? 0);
  const guestName = [form.guestTitle, form.guestFirstName, form.guestLastName].filter(Boolean).join(" ");
  const guest = form.bookFor === "guest";
  const phone = form.phone.trim() ? formatNational(form.phoneCountry, form.phone) : "";
  const guestPhone = form.guestPhone.trim() ? formatNational(form.guestPhoneCountry, form.guestPhone) : "";
  const details: Array<[string, string | undefined]> = [
    [copy.bookedBy, [form.name.trim(), form.company.trim()].filter(Boolean).join(" · ")],
    [copy.email, form.email.trim()],
    [copy.phone, phone],
    [copy.rowGuest, guest ? [guestName, form.guestEmail.trim(), guestPhone].filter(Boolean).join(" · ") : undefined],
  ];
  const ride: Array<[string, string | undefined]> = [
    [copy.service, [form.service === "hourly" ? copy.hourly : copy.oneWay, selectedClass?.name].filter(Boolean).join(" · ")],
    [booking.flightMode ? copy.estimatedPickup : copy.rowPickup, `${formatLongDate(booking.when.date)} · ${booking.when.time}`],
    [
      copy.pickupTime,
      booking.pickupAirport ? (booking.flightMode ? copy.buffer(form.bufferMinutes) : copy.fixedPickup) : undefined,
    ],
    [copy.rowFrom, form.pickup.address],
    hourly
      ? [copy.duration, quote?.includedKm ? copy.hoursKm(form.hours, quote.includedKm) : `${form.hours} hours`]
      : [copy.rowTo, form.dropoff.address],
    [
      copy.arrives,
      !hourly && route ? [arrivalTime, quote?.routeKm ? `${quote.routeKm} km` : null].filter(Boolean).join(" · ") : undefined,
    ],
    [copy.rowFlight, booking.flightNumber || undefined],
    [copy.rowWaiting, booking.airportFreeWaitMinutes ? copy.freeWait(booking.airportFreeWaitMinutes) : undefined],
    [copy.sign, form.pickupSign.trim() || undefined],
    [copy.rowNotes, form.notes.trim() || undefined],
    [copy.rowReference, form.costReference.trim() || undefined],
  ];
  const canBook = !submitting && selectedClass !== null && !staleTime;
  const action = (
    <>
      {submitting && <LoaderIcon className="animate-spin" />}
      {booking.payOnline ? copy.bookAndPay : copy.book}
    </>
  );

  return (
    <>
      <BookingLayout
        aside={
          <BookingAside booking={booking} className="hidden lg:flex">
            <PriceCard booking={booking} defaultBreakdownOpen />
            {error && (
              <p role="alert" className="m-0 mt-4 text-sm text-destructive">
                {error}
              </p>
            )}
            <LegalNote className="mt-4" />
            <PrimaryButton className="mt-3 w-full" disabled={!canBook} onClick={() => void booking.submit()}>
              {action}
            </PrimaryButton>
          </BookingAside>
        }
      >
        <Crumbs current="checkout" onStep={(step) => onStep(step)} />
        <h1 className="m-0 text-2xl font-medium tracking-tight sm:text-3xl">
          {booking.payOnline === false ? copy.reviewTitleRequest : copy.reviewTitle}
        </h1>
        <p className="m-0 mt-2 text-muted-foreground">{copy.checkoutSubtitle}</p>
        <div className="mt-8">
          <div className="flex max-w-xl flex-col gap-10">
            {staleTime && (
              <section role="alert" className="rounded-xl border border-destructive/40 bg-card p-4">
                <div className="flex gap-3">
                  <CircleAlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                  <div className="min-w-0">
                    <h2 className="m-0 text-base font-medium">{copy.staleTitle(staleTime)}</h2>
                    <p className="m-0 mt-1 text-sm text-muted-foreground">{copy.staleBody}</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <label className="block min-w-0 border-b border-input pb-2" htmlFor={booking.fieldId("date")}>
                    <span className="block text-xs text-muted-foreground">{copy.date}</span>
                    <input
                      id={booking.fieldId("date")}
                      type="date"
                      value={form.date}
                      min={booking.earliest?.date}
                      onChange={(e) => booking.update("date", e.target.value)}
                      className="w-full bg-transparent text-base outline-none"
                    />
                  </label>
                  <label className="block min-w-0 border-b border-input pb-2" htmlFor={booking.fieldId("pickupTime")}>
                    <span className="block text-xs text-muted-foreground">{copy.time}</span>
                    <select
                      id={booking.fieldId("pickupTime")}
                      value={form.time}
                      onChange={(e) => booking.update("time", e.target.value)}
                      className="w-full bg-transparent text-base outline-none"
                    >
                      <option value="">{copy.selectTime}</option>
                      {booking.timeOptions.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <PrimaryButton className="mt-4 w-full" onClick={booking.confirmTime}>
                  {copy.staleUse(form.time)}
                </PrimaryButton>
              </section>
            )}
            <section>
              <h2 className="m-0 text-lg font-medium">{copy.yourDetails}</h2>
              <Rows rows={details} />
            </section>
            <section>
              <h2 className="m-0 text-lg font-medium">{copy.payment}</h2>
              <div className="mt-4 flex gap-3 rounded-xl border border-hairline bg-card p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent">
                  <CreditCardIcon className="h-4 w-4" />
                </span>
                <p className="m-0 self-center text-sm">{booking.payOnline ? copy.payNote : copy.confirmNote}</p>
              </div>
            </section>
            <section>
              <h2 className="m-0 text-lg font-medium">{copy.yourRide}</h2>
              <Rows rows={ride} />
            </section>
          </div>
        </div>
      </BookingLayout>
      <MobileBar>
        {error && (
          <p role="alert" className="m-0 mb-3 text-sm text-destructive">
            {error}
          </p>
        )}
        <dl className="m-0 flex flex-col gap-1.5 text-sm">
          <MobilePrice label={copy.fare} value={money(fare, 2)} />
          <MobilePrice label={copy.vat(VAT_RATE)} value={money(amount - fare, 2)} />
          <MobilePrice label={copy.total} value={money(amount, 2)} strong />
        </dl>
        <LegalNote className="mt-3" />
        <PrimaryButton className="mt-3 w-full" disabled={!canBook} onClick={() => void booking.submit()}>
          {action}
        </PrimaryButton>
      </MobileBar>
    </>
  );
}

function Rows({ rows }: { rows: Array<[string, string | undefined]> }) {
  return (
    <dl className="m-0 mt-4 divide-y divide-hairline rounded-xl border border-hairline">
      {rows
        .filter((row) => !!row[1])
        .map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 px-4 py-3">
            <dt className="text-label shrink-0 text-muted-foreground">{label}</dt>
            <dd className="m-0 min-w-0 break-words text-end text-sm">{value}</dd>
          </div>
        ))}
    </dl>
  );
}

function MobilePrice({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline gap-3">
      <dt className={strong ? "font-medium" : "text-muted-foreground"}>{label}</dt>
      <span className="h-px flex-1 translate-y-[-3px] bg-hairline" />
      <dd className={strong ? "m-0 font-medium" : "m-0"}>{value}</dd>
    </div>
  );
}
