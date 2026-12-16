import { testOrderId, verifiedOrder } from "@/lib/checkout-order";
import { createHmac, timingSafeEqual } from "node:crypto";
import { albumIdIsValid } from "@/lib/album-form";
import { mercadoPagoTest, paymentApi } from "@/lib/mercado-pago-test";

function reply(status: number, stage: string) {
  console.info("MP test webhook", stage, status);
  return new Response(null, { status });
}

export async function POST(request: Request) {
  const settings = mercadoPagoTest();
  if (!settings) return new Response(null, { status: 503 });
  const params = new URL(request.url).searchParams;
  const rawId = params.get("data.id") ?? "";
  const id = rawId.toUpperCase();
  const requestId = request.headers.get("x-request-id") ?? "";
  const signature = new Map((request.headers.get("x-signature") ?? "").split(",").map(part => {
    const [key, value] = part.trim().split("=", 2);
    return [key, value] as const;
  }));
  const ts = signature.get("ts") ?? "";
  const hash = signature.get("v1") ?? "";
  if (!testOrderId.test(id) || !/^[\w-]{1,128}$/.test(requestId) || !/^\d{10,13}$/.test(ts) ||
      !/^[a-f0-9]{64}$/i.test(hash)) return reply(401, "format");
  const received = Buffer.from(hash, "hex");
  // Orders may arrive with the original case or the normalized alphanumeric ID.
  const valid = [rawId, id.toLowerCase(), id].some(value => {
    const manifest = "id:" + value + ";request-id:" + requestId + ";ts:" + ts + ";";
    return timingSafeEqual(createHmac("sha256", settings.secret.trim()).update(manifest).digest(), received);
  });
  if (!valid) return reply(401, "signature");

  try {
    const response = await fetch(`${paymentApi}/v1/orders/${id}`, {
      headers: { Authorization: `Bearer ${settings.token}` }, cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return reply(response.status === 404 ? 200 : 502, "order lookup " + response.status);
    const order = await response.json();
    const payment = verifiedOrder(order, id, settings.collector);
    if (!payment || typeof order.external_reference !== "string" || !albumIdIsValid(order.external_reference)) {
      return reply(200, "ignored");
    }
    const { error } = await settings.db.rpc("record_photo_checkout_payment", {
      order_id: order.external_reference, provider_id: id, ...payment,
    });
    return reply(error ? 502 : 200, "record");
  } catch {
    return reply(502, "processing");
  }
}
