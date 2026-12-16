import { testOrderId, verifiedOrder } from "@/lib/checkout-order";
import { createHmac, timingSafeEqual } from "node:crypto";
import { albumIdIsValid } from "@/lib/album-form";
import { mercadoPagoTest, paymentApi } from "@/lib/mercado-pago-test";

export async function POST(request: Request) {
  const settings = mercadoPagoTest();
  if (!settings) return new Response(null, { status: 503 });
  const params = new URL(request.url).searchParams;
  const id = (params.get("data.id") ?? "").toUpperCase();
  const requestId = request.headers.get("x-request-id") ?? "";
  const signature = new Map((request.headers.get("x-signature") ?? "").split(",").map(part => {
    const [key, value] = part.trim().split("=", 2);
    return [key, value] as const;
  }));
  const ts = signature.get("ts") ?? "";
  const hash = signature.get("v1") ?? "";
  if (!testOrderId.test(id) || !/^[\w-]{1,128}$/.test(requestId) || !/^\d{10,13}$/.test(ts) ||
      !/^[a-f0-9]{64}$/i.test(hash)) return new Response(null, { status: 401 });
  const expected = createHmac("sha256", settings.secret).update(`id:${id.toLowerCase()};request-id:${requestId};ts:${ts};`).digest();
  if (!timingSafeEqual(expected, Buffer.from(hash, "hex"))) return new Response(null, { status: 401 });

  try {
    const response = await fetch(`${paymentApi}/v1/orders/${id}`, {
      headers: { Authorization: `Bearer ${settings.token}` }, cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return new Response(null, { status: response.status === 404 ? 204 : 502 });
    const order = await response.json();
    const payment = verifiedOrder(order, id, settings.collector);
    if (!payment || typeof order.external_reference !== "string" || !albumIdIsValid(order.external_reference)) {
      return new Response(null, { status: 204 });
    }
    const { error } = await settings.db.rpc("record_photo_checkout_payment", {
      order_id: order.external_reference, provider_id: id, ...payment,
    });
    return new Response(null, { status: error ? 502 : 204 });
  } catch {
    return new Response(null, { status: 502 });
  }
}
