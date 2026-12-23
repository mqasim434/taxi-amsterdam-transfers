import type { ReactNode } from "react";
import type { BookingApi } from "../hooks/useBooking";
import { money } from "../lib/classes";
import { copy } from "../lib/copy";
import { ChevronDownIcon, InfoIcon, UserPlusIcon } from "./Icons";
import { PhoneField } from "./PhoneField";
import {
  BookingAside,
  BookingLayout,
  Crumbs,
  FieldIssue,
  MobileBar,
  PriceCard,
  PrimaryButton,
  type BookingStep,
} from "./BookingChrome";

const INPUT =
  "w-full border-0 border-b border-input bg-transparent px-0 pb-2 pt-1 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground aria-[invalid=true]:border-destructive";

export function DetailsStep({
  booking,
  onNext,
  onStep,
}: {
  booking: BookingApi;
  onNext: () => void;
  onStep: (step: BookingStep) => void;
}) {
  const { form, update, issues } = booking;
  const guest = form.bookFor === "guest";
  const guestName = guest ? [form.guestTitle, form.guestFirstName, form.guestLastName].filter(Boolean).join(" ") : "";
  const error = booking.error && (
    <p role="alert" className="m-0 mb-3 text-sm text-destructive">
      {booking.error}
    </p>
  );

  return (
    <>
      <BookingLayout
        aside={
          <BookingAside booking={booking} className="hidden lg:flex">
            <PriceCard booking={booking} />
            <div className="mt-5">{error}</div>
            <PrimaryButton className="w-full" disabled={booking.busy} onClick={onNext}>
              {copy.continue}
            </PrimaryButton>
          </BookingAside>
        }
      >
        <Crumbs current="pickup" onStep={onStep} />
        <h1 className="m-0 text-2xl font-medium tracking-tight sm:text-3xl">{copy.detailsTitle}</h1>
        <p className="m-0 mt-2 text-muted-foreground">{copy.detailsSubtitle}</p>
        <div className="mt-8">
          <div className="flex max-w-xl flex-col gap-10">
            {booking.airportTrip && !booking.pickupAirport && (
              <TextField
                id={booking.fieldId("flightNumber")}
                label={copy.flightNumber}
                placeholder={copy.flightPlaceholder}
                value={form.flightNumber}
                invalid={!!issues.flightNumber}
                issue={issues.flightNumber}
                autoCapitalize="characters"
                onChange={(value) => update("flightNumber", value)}
                hint={
                  <span className="flex items-center gap-1.5">
                    <InfoIcon className="h-3.5 w-3.5 shrink-0" />
                    {booking.flightNumberOnlyTrip
                      ? copy.noteLocation
                      : booking.quote?.pickupIsAirport
                        ? copy.pickupFlightHint
                        : copy.dropoffFlightHint}
                  </span>
                }
              />
            )}
            <section>
              <h2 className="m-0 text-lg font-medium">{copy.contactDetails}</h2>
              <div className="mt-5 flex flex-col gap-7">
                <TextField
                  id={booking.fieldId("name")}
                  label={copy.fullName}
                  autoComplete="name"
                  placeholder={copy.namePlaceholder}
                  value={form.name}
                  invalid={!!issues.name}
                  issue={issues.name}
                  onChange={(value) => update("name", value)}
                />
                <TextField
                  id={booking.fieldId("email")}
                  label={copy.email}
                  type="email"
                  autoComplete="email"
                  placeholder={copy.emailPlaceholder}
                  value={form.email}
                  invalid={!!issues.email}
                  issue={issues.email}
                  onChange={(value) => update("email", value)}
                />
                <div>
                  <PhoneField
                    id={booking.fieldId("phone")}
                    label={copy.phone}
                    country={form.phoneCountry}
                    onCountryChange={(iso) => update("phoneCountry", iso)}
                    value={form.phone}
                    onChange={(value) => update("phone", value)}
                    invalid={!!issues.phone}
                  />
                  <FieldIssue text={issues.phone} />
                </div>
                <TextField
                  id={booking.fieldId("company")}
                  label={copy.company}
                  autoComplete="organization"
                  value={form.company}
                  onChange={(value) => update("company", value)}
                />
                <TextField
                  id={booking.fieldId("costReference")}
                  label={copy.reference}
                  placeholder={copy.referencePlaceholder}
                  value={form.costReference}
                  onChange={(value) => update("costReference", value)}
                />
                <div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={guest}
                    onClick={() => update("bookFor", guest ? "myself" : "guest")}
                    className="flex w-full items-center gap-3 text-start"
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${guest ? "bg-primary text-primary-foreground" : "bg-accent"}`}>
                      <UserPlusIcon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{copy.someoneElse}</span>
                      <span className="block text-sm text-muted-foreground">{copy.guestBody}</span>
                    </span>
                    <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${guest ? "bg-primary" : "bg-input"}`}>
                      <span
                        className={`absolute top-0.5 h-5 w-5 rounded-full bg-background shadow transition-[inset-inline-start] ${guest ? "start-[1.125rem]" : "start-0.5"}`}
                      />
                    </span>
                  </button>
                  {guest && <GuestFields booking={booking} />}
                </div>
              </div>
            </section>
            <section>
              <h2 className="m-0 text-lg font-medium">{copy.pickupPrefs}</h2>
              <div className="mt-5 flex flex-col gap-7">
                <TextField
                  id={booking.fieldId("pickupSign")}
                  label={copy.signOptional}
                  placeholder={guestName || form.name.trim() || copy.signPlaceholder}
                  value={form.pickupSign}
                  onChange={(value) => update("pickupSign", value)}
                  hint={copy.signHint}
                />
                <div>
                  <label htmlFor={booking.fieldId("notes")} className="block text-xs text-muted-foreground">
                    {copy.notes}
                  </label>
                  <textarea
                    id={booking.fieldId("notes")}
                    rows={3}
                    placeholder={copy.notesPlaceholder}
                    value={form.notes}
                    onChange={(e) => update("notes", e.target.value)}
                    className={`${INPUT} resize-none`}
                  />
                </div>
              </div>
            </section>
            {form.service === "hourly" && (
              <p className="m-0 text-sm text-muted-foreground">
                <span className="block font-medium text-foreground">{copy.hourlyNoteTitle}</span>
                {copy.hourlyNote}
              </p>
            )}
          </div>
        </div>
      </BookingLayout>
      <MobileBar>
        {error}
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{booking.selectedClass?.name}</div>
            <div className="text-xs text-muted-foreground">{booking.price === null ? "–" : money(booking.price, 0)}</div>
          </div>
          <PrimaryButton disabled={booking.busy} onClick={onNext}>
            {copy.continue}
          </PrimaryButton>
        </div>
      </MobileBar>
    </>
  );
}

function GuestFields({ booking }: { booking: BookingApi }) {
  const { form, update, issues } = booking;
  return (
    <div className="mt-4 flex flex-col gap-5">
      <label className="block">
        <span className="block text-xs text-muted-foreground">{copy.guestTitle}</span>
        <span className="relative block border-b border-input focus-within:border-foreground">
          <select
            value={form.guestTitle}
            onChange={(e) => update("guestTitle", e.target.value)}
            className="w-full appearance-none bg-transparent py-1 text-base outline-none"
          >
            {Object.values(copy.titles).map((title) => (
              <option key={title} value={title}>
                {title}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute end-0 top-1/2 h-4 w-4 -translate-y-1/2" />
        </span>
      </label>
      <UnderlineField
        id={booking.fieldId("guestFirstName")}
        label={copy.firstName}
        placeholder={copy.firstNamePh}
        value={form.guestFirstName}
        issue={issues.guestFirstName}
        onChange={(value) => update("guestFirstName", value)}
      />
      <UnderlineField
        id={booking.fieldId("guestLastName")}
        label={copy.lastName}
        placeholder={copy.lastNamePh}
        value={form.guestLastName}
        issue={issues.guestLastName}
        onChange={(value) => update("guestLastName", value)}
      />
      <UnderlineField
        id={booking.fieldId("guestEmail")}
        label={copy.email}
        type="email"
        placeholder={copy.guestEmailPh}
        value={form.guestEmail}
        issue={issues.guestEmail}
        onChange={(value) => update("guestEmail", value)}
      />
      <div>
        <PhoneField
          id={booking.fieldId("guestPhone")}
          label={copy.guestPhone}
          country={form.guestPhoneCountry}
          onCountryChange={(iso) => update("guestPhoneCountry", iso)}
          value={form.guestPhone}
          onChange={(value) => update("guestPhone", value)}
          invalid={!!issues.guestPhone}
        />
        <FieldIssue text={issues.guestPhone} />
        <p className="mt-1.5 text-xs text-muted-foreground">{copy.guestPhoneHint}</p>
      </div>
    </div>
  );
}

function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  autoComplete,
  autoCapitalize,
  invalid,
  issue,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
  autoCapitalize?: string;
  invalid?: boolean;
  issue?: string;
  hint?: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs text-muted-foreground">
        {label}
      </label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        autoCapitalize={autoCapitalize}
        placeholder={placeholder}
        value={value}
        aria-invalid={invalid || undefined}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT}
      />
      <FieldIssue text={issue} />
      {hint && <p className="m-0 mt-1.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function UnderlineField({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  issue,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  issue?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block">
        <span className="block text-xs text-muted-foreground">{label}</span>
        <span className={`relative block border-b ${issue ? "border-destructive" : "border-input focus-within:border-foreground"}`}>
          <input
            id={id}
            type={type}
            value={value}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-transparent py-1 text-base outline-none placeholder:text-muted-foreground"
          />
        </span>
      </label>
      <FieldIssue text={issue} />
    </div>
  );
}
