import { supabase } from "./supabase";
import type { BookingFormState, BookingRecord, FlightCheck, Quote } from "./types";

async function local<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json()) as T & { error?: string; fields?: Record<string, string> };
  if (!res.ok) {
    const err = new Error(data.error || "Request failed") as Error & {
      fields?: Record<string, string>;
      status?: number;
    };
    err.fields = data.fields;
    err.status = res.status;
    throw err;
  }
  return data;
}

async function invoke<T>(name: string, body: unknown): Promise<T> {
  if (!supabase) return local<T>(`/api/${name}`, body);
  try {
    return await invokeRemote<T>(name, body);
  } catch (err) {
    if (typeof window !== "undefined" && window.location.hostname === "localhost") {
      return local<T>(`/api/${name}`, body);
    }
    throw err;
  }
}

async function invokeRemote<T>(name: string, body: unknown): Promise<T> {
  if (!supabase) return local<T>(`/api/${name}`, body);
  const { data, error } = await supabase.functions.invoke(name, { body: body as Record<string, unknown> });
  if (error) {
    const details = (error as { context?: { json?: () => Promise<{ error?: string; fields?: Record<string, string> }> } })
      .context;
    let payload: { error?: string; fields?: Record<string, string> } | undefined;
    try {
      payload = details?.json ? await details.json() : undefined;
    } catch {
      payload = undefined;
    }
    const err = new Error(payload?.error || error.message) as Error & { fields?: Record<string, string> };
    err.fields = payload?.fields;
    throw err;
  }
  return data as T;
}

export function quoteTrip(input: unknown) {
  return invoke<Quote>("quote", input);
}

export function lookupFlight(input: { flightNumber: string; date: string; placeId?: string }) {
  return invoke<FlightCheck>("flight", input);
}

export function requestBooking(input: unknown) {
  return invoke<{
    type: "success" | "processing" | "payment_required" | "too_soon" | "price_changed" | "valid";
    id?: string;
    url?: string;
    amount?: number | null;
  }>("book", input);
}

export function getBooking(id: string) {
  return invoke<BookingRecord & { payload?: BookingFormState; classId?: string }>("booking", { id });
}

export async function downloadReceipt(id: string) {
  if (!supabase || (typeof window !== "undefined" && window.location.hostname === "localhost")) {
    try {
      if (supabase) {
        const { data, error } = await supabase.functions.invoke("receipt", { body: { id } });
        if (!error) {
          if (data instanceof Blob) return data;
          return new Blob([typeof data === "string" ? data : JSON.stringify(data)], { type: "text/plain" });
        }
      }
    } catch {
      /* local fallback */
    }
    const res = await fetch(`/api/receipt?id=${encodeURIComponent(id)}`);
    if (!res.ok) throw new Error("receipt");
    return res.blob();
  }
  const { data, error } = await supabase.functions.invoke("receipt", { body: { id } });
  if (error) throw error;
  if (data instanceof Blob) return data;
  return new Blob([typeof data === "string" ? data : JSON.stringify(data)], { type: "text/plain" });
}
