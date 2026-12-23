export const TIME_SLOTS = Array.from({ length: 144 }, (_, i) => {
  const h = String(Math.floor(i / 6)).padStart(2, "0");
  const m = String((i % 6) * 10).padStart(2, "0");
  return `${h}:${m}`;
});

export const LANDING_SLOTS = Array.from({ length: 288 }, (_, i) => {
  const h = String(Math.floor(i / 12)).padStart(2, "0");
  const m = String((i % 12) * 5).padStart(2, "0");
  return `${h}:${m}`;
});

export function amsterdamNow(date = new Date()) {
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
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

export function earliestPickup(now = new Date()) {
  const lead = new Date(now.getTime() + 60 * 60 * 1000);
  const rounded = new Date(Math.ceil(lead.getTime() / (10 * 60 * 1000)) * 10 * 60 * 1000);
  return amsterdamNow(rounded);
}

export function addMinutes(date: string, time: string, minutes: number) {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + minutes;
  const dayOffset = Math.floor(total / 1440);
  const wrapped = ((total % 1440) + 1440) % 1440;
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + dayOffset);
  return {
    date: next.toISOString().slice(0, 10),
    time: `${String(Math.floor(wrapped / 60)).padStart(2, "0")}:${String(wrapped % 60).padStart(2, "0")}`,
  };
}

export function formatLongDate(iso: string) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

export function formatCompactDate(iso: string) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

export function shortPlace(address: string) {
  return address.split(",")[0] ?? address;
}
