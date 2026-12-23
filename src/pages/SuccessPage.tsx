import { useEffect, useState } from "react";
import { downloadReceipt, getBooking } from "../lib/api";
import { STUDIO_IMAGE } from "../lib/assets";
import { CLASSES, money, type ClassId } from "../lib/classes";
import { copy } from "../lib/copy";
import { formatLongDate } from "../lib/time";
import { CircleCheckIcon, CircleXIcon, LoaderIcon } from "../components/Icons";

type StoredPayload = {
  service?: "transfer" | "hourly";
  pickup?: { address?: string };
  dropoff?: { address?: string };
  date?: string;
  time?: string;
  pickupTime?: string;
  hours?: number;
  classId?: ClassId | "";
  pickupMethod?: "flight" | "time";
  bufferMinutes?: number;
  airportPickup?: { method?: "flight" | "time"; bufferMinutes?: number };
  guest?: { title?: string; firstName?: string; lastName?: string };
  bookFor?: "myself" | "guest";
  guestTitle?: string;
  guestFirstName?: string;
  guestLastName?: string;
};

type SuccessBooking = {
  id: string;
  status: string;
  email: string;
  amount: number;
  payOnline: boolean;
  classId?: ClassId;
  payload?: StoredPayload;
};

const PHASE: Record<string, "request" | "confirmed" | "waiting" | "confirming" | "failed" | "cancelled" | "completed" | "declined" | "refunded"> = {
  requested: "request",
  request_received: "request",
  confirmed: "confirmed",
  pending: "waiting",
  awaiting_payment: "waiting",
  confirming: "confirming",
  payment_failed: "failed",
  failed: "failed",
  cancelled: "cancelled",
  completed: "completed",
  declined: "declined",
  refunded: "refunded",
};

export function SuccessPage() {
  const id = new URLSearchParams(window.location.search).get("id");
  const [booking, setBooking] = useState<SuccessBooking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [receiptError, setReceiptError] = useState(false);

  useEffect(() => {
    document.title = `Booking received - Taxi Amsterdam Transfers`;
  }, []);

  useEffect(() => {
    if (!id) {
      setError(copy.successNoRef);
      return;
    }
    let cancelled = false;
    getBooking(id)
      .then((row) => {
        if (!cancelled) {
          setBooking({
            ...row,
            classId: row.classId as ClassId | undefined,
            payload: row.payload as SuccessBooking["payload"],
          });
        }
      })
      .catch(() => {
        if (!cancelled) setError(copy.successLoadFailed);
      });
    return () => {
      cancelled = true;
    };
  }, [id, tick]);

  const phase = booking ? PHASE[booking.status] ?? "request" : null;
  const waiting = phase === "waiting" || phase === "confirming";

  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => setTick((n) => n + 1), 2000);
    return () => window.clearTimeout(timer);
  }, [waiting, booking, tick]);

  const failed = phase === "failed" || phase === "cancelled" || phase === "declined" || phase === "refunded";
  const Icon = failed ? CircleXIcon : phase === "waiting" || phase === "confirming" ? LoaderIcon : CircleCheckIcon;
  const payload = booking?.payload;
  const classId = (booking?.classId || payload?.classId || "business") as ClassId;
  const cls = CLASSES.find((c) => c.id === classId);
  const pickupMethod = payload?.airportPickup?.method ?? payload?.pickupMethod;
  const bufferMinutes = payload?.airportPickup?.bufferMinutes ?? payload?.bufferMinutes ?? 15;
  const guestName =
    payload?.guest
      ? [payload.guest.title, payload.guest.firstName, payload.guest.lastName].filter(Boolean).join(" ")
      : payload?.bookFor === "guest"
        ? [payload.guestTitle, payload.guestFirstName, payload.guestLastName].filter(Boolean).join(" ")
        : "";

  const title =
    phase === "confirmed"
      ? copy.confirmedTitle
      : phase === "waiting"
        ? copy.waitingTitle
        : phase === "confirming"
          ? copy.confirmingTitle
          : phase === "failed"
            ? copy.failedTitle
            : copy.successTitle;
  const body =
    phase === "confirmed"
      ? copy.confirmedBody(booking?.email ?? "")
      : phase === "waiting"
        ? copy.waitingBody
        : phase === "confirming"
          ? copy.confirmingBody
          : phase === "failed"
            ? copy.failedBody
            : copy.successBody(booking?.email ?? "");

  return (
    <div className="mx-auto flex max-w-[640px] flex-col items-center px-4 py-16 text-center sm:py-24">
      {error ? (
        <>
          <CircleXIcon className="mb-6 h-14 w-14 text-destructive" />
          <h1 className="m-0 text-3xl font-medium tracking-tight">{copy.successError}</h1>
          <p className="mt-3 text-muted-foreground">{error}</p>
        </>
      ) : !booking || !phase ? (
        <LoaderIcon className="mt-20 h-8 w-8 animate-spin text-muted-foreground" />
      ) : (
        <>
          <Icon className={`mb-6 h-14 w-14 ${failed ? "text-destructive" : "text-primary"} ${phase === "waiting" || phase === "confirming" ? "animate-spin" : ""}`} />
          <h1 className="m-0 text-balance text-3xl font-medium tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-[460px] text-muted-foreground">
            {phase === "request" || phase === "confirmed" ? (
              <>
                {body.split(booking.email)[0]}
                <span className="text-foreground">{booking.email}</span>
                {body.split(booking.email)[1]}
              </>
            ) : (
              body
            )}
          </p>
          {waiting && tick >= 15 && (
            <button
              type="button"
              className="mt-6 inline-flex h-11 items-center justify-center rounded-full border border-input px-6 text-sm font-medium"
              onClick={() => setTick(0)}
            >
              {copy.refresh}
            </button>
          )}
          {STUDIO_IMAGE[classId] && (
            <img
              src={STUDIO_IMAGE[classId]}
              alt={cls?.vehicle ?? ""}
              className="mt-8 aspect-[3/2] w-full rounded-xl border border-hairline bg-white object-cover object-left"
            />
          )}
          <dl className="mt-6 w-full divide-y divide-hairline rounded-lg border border-hairline bg-card text-start">
            <SuccessRow label={copy.rowReference} value={booking.id.slice(0, 8).toUpperCase()} />
            <SuccessRow
              label={copy.service}
              value={`${payload?.service === "hourly" ? copy.hourly : copy.oneWay} · ${cls?.name ?? ""}`}
            />
            <SuccessRow
              label={copy.rowPickup}
              value={`${formatLongDate(payload?.date ?? "")} · ${payload?.pickupTime ?? payload?.time ?? ""}`}
            />
            {pickupMethod && (
              <SuccessRow
                label={copy.pickupTime}
                value={pickupMethod === "flight" ? copy.buffer(bufferMinutes) : copy.fixedPickup}
              />
            )}
            <SuccessRow label={copy.rowFrom} value={payload?.pickup?.address ?? ""} />
            {payload?.dropoff?.address && payload.service !== "hourly" && (
              <SuccessRow label={copy.rowTo} value={payload.dropoff.address} />
            )}
            {payload?.service === "hourly" && payload.hours != null && (
              <SuccessRow label={copy.duration} value={copy.hoursCount(payload.hours)} />
            )}
            {guestName && <SuccessRow label={copy.rowGuest} value={guestName} />}
            {cls && <SuccessRow label={copy.passengers} value={String(cls.maxPassengers)} />}
            <SuccessRow label={copy.rowPrice} value={money(booking.amount, 0)} />
          </dl>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              className="inline-flex h-11 items-center justify-center rounded-full border border-input px-6 text-sm font-medium"
              onClick={async () => {
                try {
                  const blob = await downloadReceipt(booking.id);
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `receipt-${booking.id}.txt`;
                  a.click();
                  URL.revokeObjectURL(url);
                  setReceiptError(false);
                } catch {
                  setReceiptError(true);
                }
              }}
            >
              {copy.successReceipt}
            </button>
            <a
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-full border border-input px-6 text-sm font-medium"
            >
              {copy.successAnother}
            </a>
          </div>
          {receiptError && <p className="mt-3 text-sm text-destructive">{copy.successReceiptFailed}</p>}
        </>
      )}
    </div>
  );
}

function SuccessRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 py-3.5">
      <dt className="text-label text-muted-foreground">{label}</dt>
      <dd className="m-0 text-end text-sm font-medium">{value}</dd>
    </div>
  );
}
