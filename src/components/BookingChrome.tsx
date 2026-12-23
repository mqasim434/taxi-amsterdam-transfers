import type { ReactNode } from "react";
import type { BookingApi } from "../hooks/useBooking";
import { money, VAT_RATE } from "../lib/classes";
import { copy } from "../lib/copy";
import { ChevronDownIcon, ChevronRightIcon, ClockIcon } from "./Icons";
import { TripMap } from "./TripMap";
import { useState } from "react";

export const STEP_CONTAINER = "mx-auto w-full max-w-[1600px] px-6 sm:px-11 lg:px-gutter";

const STEPS = ["experience", "pickup", "checkout"] as const;
const STEP_LABEL = {
  experience: copy.crumbVehicle,
  pickup: copy.detailsTitle,
  checkout: copy.reviewTitle,
};

export type BookingStep = (typeof STEPS)[number];

export function BookingLayout({ aside, children }: { aside: ReactNode; children: ReactNode }) {
  return (
    <div className={`${STEP_CONTAINER} pb-10 pt-6 sm:pt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-10 lg:pb-0`}>
      <div className="min-w-0 lg:pb-8">{children}</div>
      {aside}
    </div>
  );
}

export function MobileBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-40 rounded-t-2xl border-t border-hairline bg-background pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-4 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] lg:hidden">
      {children}
    </div>
  );
}

export function Crumbs({ current, onStep }: { current: BookingStep; onStep: (step: BookingStep) => void }) {
  const index = STEPS.indexOf(current);
  return (
    <nav aria-label={copy.crumbLabel} className="mb-4">
      <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0 text-sm text-muted-foreground">
        {STEPS.map((step, i) => (
          <li key={step} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRightIcon className="h-3.5 w-3.5" aria-hidden="true" />}
            {i < index ? (
              <button
                type="button"
                onClick={() => onStep(step)}
                className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                {STEP_LABEL[step]}
              </button>
            ) : (
              <span aria-current={i === index ? "step" : undefined} className={i === index ? "font-medium text-foreground" : undefined}>
                {STEP_LABEL[step]}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function BookingAside({
  booking,
  children,
  className = "",
}: {
  booking: BookingApi;
  children: ReactNode;
  className?: string;
}) {
  const hourly = booking.form.service === "hourly";
  return (
    <aside className={`flex flex-col gap-4 lg:sticky lg:top-[103px] lg:h-[calc(100svh-103px)] ${className}`}>
      <div className="relative hidden min-h-60 flex-1 overflow-hidden rounded-xl border border-hairline lg:block">
        <TripMap
          pickup={booking.form.pickup}
          dropoff={hourly ? undefined : booking.form.dropoff}
          path={hourly ? undefined : booking.route?.path}
          pickupTime={booking.when.time}
          dropoffTime={booking.arrivalTime}
          hourly={hourly}
        />
      </div>
      <div className="rounded-xl border border-hairline bg-card p-5 lg:rounded-b-none lg:border-b-0">{children}</div>
    </aside>
  );
}

export function PriceCard({ booking, defaultBreakdownOpen = false }: { booking: BookingApi; defaultBreakdownOpen?: boolean }) {
  const selected = booking.selectedClass;
  const [open, setOpen] = useState(defaultBreakdownOpen);
  if (!selected) {
    return (
      <div aria-hidden="true">
        <div className="flex h-7 items-center justify-between">
          <div className="h-5 w-36 animate-pulse rounded bg-accent" />
          <div className="h-5 w-16 animate-pulse rounded bg-accent" />
        </div>
        <div className="mt-0.5 flex h-5 items-center">
          <div className="h-3.5 w-52 animate-pulse rounded bg-accent" />
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-lg font-medium">{selected.name}</span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="class-price-breakdown"
          onClick={() => setOpen((v) => !v)}
          className="flex shrink-0 items-center gap-1 text-xl font-medium"
        >
          {money(selected.amount, 0)}
          <ChevronDownIcon className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      <p className="m-0 mt-0.5 text-sm text-muted-foreground">{copy.orSimilar(selected.vehicle)}</p>
      {booking.form.service === "hourly" && booking.quote?.includedKm !== undefined && (
        <p className="m-0 mt-3 flex items-center gap-2 font-mono text-xs text-muted-foreground">
          <ClockIcon className="h-3.5 w-3.5" />
          {copy.hoursKm(booking.form.hours, booking.quote.includedKm)}
        </p>
      )}
      {open && (
        <dl id="class-price-breakdown" className="m-0 mt-4 flex flex-col gap-3 text-sm">
          <PriceRow label={copy.fare} value={money(selected.amount - selected.vatAmount, 2)} />
          <PriceRow label={copy.vat(VAT_RATE)} value={money(selected.vatAmount, 2)} />
        </dl>
      )}
    </>
  );
}

export function PriceRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${strong ? "border-t border-hairline pt-3 font-medium" : ""}`}>
      <dt>{label}</dt>
      {!strong && <span className="flex-1 border-b border-hairline" />}
      <dd className="m-0 whitespace-nowrap font-mono">{value}</dd>
    </div>
  );
}

export function LegalNote({ className = "" }: { className?: string }) {
  return (
    <p className={`m-0 text-xs text-muted-foreground ${className}`}>
      By booking, you accept our{" "}
      <a href="/terms" className="link">
        {copy.legalTerms}
      </a>{" "}
      and{" "}
      <a href="/privacy" className="link">
        {copy.legalPrivacy}
      </a>
      .
    </p>
  );
}

export function PrimaryButton({
  children,
  className = "",
  disabled,
  onClick,
  type = "button",
}: {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary px-8 font-sans text-sm font-medium text-primary-foreground transition-[color,background-color,border-color,transform] hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

export function FieldIssue({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p role="alert" className="m-0 mt-1.5 flex items-start gap-1.5 text-[13px] leading-4 text-destructive">
      {text}
    </p>
  );
}
