import { createHmac, timingSafeEqual } from "node:crypto";
import { albumIdIsValid } from "@/lib/album-form";
import { mercadoPagoTest, paymentApi } from "@/lib/mercado-pago-test";

export async function POST(request: Request) {
  const settings = mercadoPagoTest();
  if (!settings) return new Response(null, { status: 503 });
  const params = new URL(request.url).searchParams;
  const id = params.get("data.id") ?? "";
  const requestId = request.headers.get("x-request-id") ?? "";
  const signature = new Map((request.headers.get("x-signature") ?? "").split(",").map(part => {
    const [key, value] = part.trim().split("=", 2);
    return [key, value] as const;
  }));
  const ts = signature.get("ts") ?? "";
  const hash = signature.get("v1") ?? "";
  if (!/^\d{1,24}$/.test(id) || !/^[\w-]{1,128}$/.test(requestId) || !/^\d{10,13}$/.test(ts) ||
      !/^[a-f0-9]{64}$/i.test(hash)) return new Response(null, { status: 401 });
  const expected = createHmac("sha256", settings.secret).update(`id:${id};request-id:${requestId};ts:${ts};`).digest();
  if (!timingSafeEqual(expected, Buffer.from(hash, "hex"))) return new Response(null, { status: 401 });

  try {
    const response = await fetch(`${paymentApi}/v1/payments/${id}`, {
      headers: { Authorization: `Bearer ${settings.token}` }, cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return new Response(null, { status: response.status === 404 ? 204 : 502 });
    const payment = await response.json();
    if (String(payment.id) !== id || payment.live_mode !== false || payment.currency_id !== "CLP" ||
        String(payment.collector_id) !== settings.collector || !Number.isInteger(payment.transaction_amount) ||
        typeof payment.external_reference !== "string" || !albumIdIsValid(payment.external_reference)) {
      return new Response(null, { status: 204 });
    }
    const state = payment.status === "approved" ? "paid" :
      ["refunded", "charged_back"].includes(payment.status) ? "refunded" : null;
    if (!state) return new Response(null, { status: 204 });
    const { error } = await settings.db.rpc("record_photo_checkout_payment", {
      order_id: payment.external_reference, provider_id: id, amount: payment.transaction_amount,
      state, approved_at: payment.date_approved ?? null,
    });
    return new Response(null, { status: error ? 502 : 204 });
  } catch {
    return new Response(null, { status: 502 });
  }
}
