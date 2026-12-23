import { handleOptions, json, text } from "../_shared/cors.ts";
import { admin } from "../_shared/db.ts";
import { classById } from "../_shared/engine.ts";

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;
  try {
    const url = new URL(req.url);
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const id = url.searchParams.get("id") || body.id;
    const { data } = await admin().from("chauffeur_bookings").select("*").eq("id", id).maybeSingle();
    if (!data) return json({ error: "not_found" }, 404);
    const cls = classById(data.class_id);
    const receipt = [
      "Taxi Amsterdam Transfers",
      `Booking ${data.id}`,
      `Status ${data.status}`,
      `Class ${cls?.name ?? data.class_id}`,
      `Amount EUR ${Number(data.amount).toFixed(2)}`,
      `Email ${data.email}`,
    ].join("\n");
    return text(receipt, `receipt-${data.id}.txt`);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "error" }, 500);
  }
});
