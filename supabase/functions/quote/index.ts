import { handleOptions, json } from "../_shared/cors.ts";
import { buildQuote, tooSoon, earliestPickup } from "../_shared/engine.ts";

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;
  try {
    const body = await req.json();
    const fields: Record<string, string> = {};
    if (!body.pickup?.lat) fields.pickup = body.pickup?.address ? "invalid" : "missing";
    if (body.service !== "hourly") {
      if (!body.dropoff?.lat) fields.dropoff = body.dropoff?.address ? "invalid" : "missing";
      if (body.pickup?.placeId && body.pickup.placeId === body.dropoff?.placeId) fields.dropoff = "same";
    }
    if (Object.keys(fields).length) return json({ error: "invalid_fields", fields }, 400);
    const quote = buildQuote(body);
    if (tooSoon(body.date, body.pickupTime)) quote.earliestPickup = earliestPickup();
    return json(quote);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "error" }, 500);
  }
});
