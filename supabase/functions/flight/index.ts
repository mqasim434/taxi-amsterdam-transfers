import { handleOptions, json } from "../_shared/cors.ts";
import { lookupFlight } from "../_shared/engine.ts";

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;
  try {
    const body = await req.json();
    return json(await lookupFlight(body.flightNumber ?? "", body.date ?? ""));
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "error" }, 500);
  }
});
