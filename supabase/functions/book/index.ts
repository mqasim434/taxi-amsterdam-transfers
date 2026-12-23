import { handleOptions, json } from "../_shared/cors.ts";
import { admin } from "../_shared/db.ts";
import { buildQuote, tooSoon } from "../_shared/engine.ts";

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;
  try {
    const body = await req.json();
    if (tooSoon(body.date, body.pickupTime)) return json({ type: "too_soon" });
    const quote = buildQuote(body);
    const selected = quote.classes.find((c) => c.id === body.classId) ?? quote.classes[0];
    if (body.expectedAmount != null && selected.amount !== body.expectedAmount) {
      return json({ type: "price_changed", amount: selected.amount });
    }
    if (body.validateOnly) return json({ type: "valid" });
    const id = crypto.randomUUID();
    const payOnline = Boolean(Deno.env.get("MOLLIE_API_KEY")) && body.payOnline !== false;
    const { error } = await admin().from("chauffeur_bookings").insert({
      id,
      status: payOnline ? "pending" : "requested",
      email: body.email,
      amount: selected.amount,
      pay_online: payOnline,
      class_id: selected.id,
      payload: body,
    });
    if (error) return json({ error: error.message }, 500);
    if (payOnline && Deno.env.get("MOLLIE_API_KEY")) {
      const origin = Deno.env.get("PUBLIC_ORIGIN") || "http://localhost:5173";
      const mollie = await fetch("https://api.mollie.com/v2/payments", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${Deno.env.get("MOLLIE_API_KEY")}`,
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
        return json({ type: "payment_required", id, url: payment._links.checkout.href });
      }
    }
    return json({ type: "success", id });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "error" }, 500);
  }
});
