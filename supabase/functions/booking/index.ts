import { handleOptions, json } from "../_shared/cors.ts";
import { admin } from "../_shared/db.ts";

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;
  try {
    const url = new URL(req.url);
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const id = url.searchParams.get("id") || body.id;
    if (!id) return json({ error: "not_found" }, 404);
    const { data, error } = await admin().from("chauffeur_bookings").select("*").eq("id", id).maybeSingle();
    if (error || !data) return json({ error: "not_found" }, 404);
    return json({
      id: data.id,
      status: data.status,
      email: data.email,
      amount: Number(data.amount),
      payOnline: data.pay_online,
      classId: data.class_id,
      payload: data.payload,
    });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "error" }, 500);
  }
});
