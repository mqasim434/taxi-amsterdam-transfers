import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";
import { buildQuote, lookupFlight, newId, type StoredBooking } from "./engine";
import { CLASSES } from "../src/lib/classes";
import { earliestPickup } from "../src/lib/time";

const dataDir = path.resolve("server/data");
const dataFile = path.join(dataDir, "bookings.json");

function readBookings(): StoredBooking[] {
  try {
    return JSON.parse(fs.readFileSync(dataFile, "utf8")) as StoredBooking[];
  } catch {
    return [];
  }
}

function writeBookings(rows: StoredBooking[]) {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(rows, null, 2));
}

function send(res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b?: string) => void }, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

async function readBody(req: { on: (ev: string, cb: (c: Buffer) => void) => void }) {
  const chunks: Buffer[] = [];
  await new Promise<void>((resolve) => {
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve());
  });
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function tooSoon(date?: string, time?: string) {
  if (!date || !time) return false;
  const earliest = earliestPickup();
  return date < earliest.date || (date === earliest.date && time < earliest.time);
}

export async function handleApi(
  req: { method?: string; url?: string; on: (ev: string, cb: (c: Buffer) => void) => void },
  res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b?: string) => void },
) {
  const url = new URL(req.url ?? "/", "http://localhost");
  const route = url.pathname.replace(/^\/api\//, "");
  try {
    if (route === "quote" && req.method === "POST") {
      const body = await readBody(req);
      const fields: Record<string, string> = {};
      if (!body.pickup?.lat) fields.pickup = body.pickup?.address ? "invalid" : "missing";
      if (body.service !== "hourly") {
        if (!body.dropoff?.lat) fields.dropoff = body.dropoff?.address ? "invalid" : "missing";
        if (body.pickup?.placeId && body.pickup.placeId === body.dropoff?.placeId) fields.dropoff = "same";
      }
      if (!body.date) fields.date = "missing";
      if (!body.pickupTime) fields.pickupTime = "missing";
      if (Object.keys(fields).length) return send(res, 400, { error: "invalid_fields", fields });
      const quote = buildQuote(body);
      if (tooSoon(body.date, body.pickupTime)) {
        quote.earliestPickup = earliestPickup();
      }
      return send(res, 200, quote);
    }
    if (route === "flight" && req.method === "POST") {
      const body = await readBody(req);
      return send(res, 200, await lookupFlight(body.flightNumber ?? "", body.date ?? ""));
    }
    if (route === "book" && req.method === "POST") {
      const body = await readBody(req);
      if (tooSoon(body.date, body.pickupTime)) return send(res, 200, { type: "too_soon" });
      const quote = buildQuote(body);
      const selected = quote.classes.find((c) => c.id === body.classId) ?? quote.classes[0];
      if (body.expectedAmount != null && selected.amount !== body.expectedAmount) {
        return send(res, 200, { type: "price_changed", amount: selected.amount });
      }
      if (body.validateOnly) return send(res, 200, { type: "valid" });
      const id = newId();
      const payOnline = Boolean(process.env.MOLLIE_API_KEY) && body.payOnline !== false;
      const row: StoredBooking = {
        id,
        status: payOnline ? "pending" : "requested",
        email: body.email,
        amount: selected.amount,
        payOnline,
        classId: selected.id,
        payload: body,
        createdAt: new Date().toISOString(),
      };
      writeBookings([...readBookings(), row]);
      if (payOnline && process.env.MOLLIE_API_KEY) {
        const origin = process.env.PUBLIC_ORIGIN || "http://localhost:5173";
        const mollie = await fetch("https://api.mollie.com/v2/payments", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.MOLLIE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: { currency: "EUR", value: selected.amount.toFixed(2) },
            description: `Taxi Amsterdam Transfers ${id.slice(0, 8)}`,
            redirectUrl: `${origin}/chauffeur/success?id=${id}`,
            method: ["ideal", "creditcard", "applepay", "paypal"],
          }),
        });
        const payment = (await mollie.json()) as { _links?: { checkout?: { href?: string } } };
        if (payment._links?.checkout?.href) {
          return send(res, 200, { type: "payment_required", id, url: payment._links.checkout.href });
        }
      }
      return send(res, 200, { type: "success", id });
    }
    if (route === "booking") {
      const id = url.searchParams.get("id") || (req.method === "POST" ? (await readBody(req)).id : "");
      const row = readBookings().find((b) => b.id === id);
      if (!row) return send(res, 404, { error: "not_found" });
      return send(res, 200, row);
    }
    if (route === "receipt") {
      const id = url.searchParams.get("id") || "";
      const row = readBookings().find((b) => b.id === id);
      if (!row) return send(res, 404, { error: "not_found" });
      const cls = CLASSES.find((c) => c.id === row.classId);
      const text = [
        "Taxi Amsterdam Transfers",
        `Booking ${row.id}`,
        `Status ${row.status}`,
        `Class ${cls?.name ?? row.classId}`,
        `Amount EUR ${row.amount.toFixed(2)}`,
        `Email ${row.email}`,
      ].join("\n");
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/plain");
      res.setHeader("Content-Disposition", `attachment; filename="receipt-${row.id}.txt"`);
      res.end(text);
      return;
    }
    send(res, 404, { error: "not_found" });
  } catch (err) {
    send(res, 500, { error: err instanceof Error ? err.message : "error" });
  }
}

export function apiPlugin(): Plugin {
  return {
    name: "tat-api",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith("/api/")) return next();
        void handleApi(req, res);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith("/api/")) return next();
        void handleApi(req, res);
      });
    },
  };
}
