import { testOrderId } from "@/lib/checkout-order";
import { albumIdIsValid } from "@/lib/album-form";
import { checkoutSite, mercadoPagoTest, paymentApi } from "@/lib/mercado-pago-test";
import { publicPhotoAlbum } from "@/lib/public-photo-album";
import { publicPhotoIds } from "@/lib/photo-pilot";

export async function POST(request: Request) {
  const settings = mercadoPagoTest();
  const album = publicPhotoAlbum();
  if (!settings || !album) return Response.json({ error: "El pago de prueba todavía no está disponible." }, { status: 503 });
  if (request.headers.get("origin") !== checkoutSite) return new Response(null, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.ids) || body.ids.length < 1 || body.ids.length > 20 ||
      body.ids.some((id: unknown) => typeof id !== "string" || !albumIdIsValid(id))) {
    return Response.json({ error: "Revisa las fotos que elegiste." }, { status: 400 });
  }

  try {
    const sellerResponse = await fetch(`${paymentApi}/users/me`, {
      headers: { Authorization: `Bearer ${settings.token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    const seller = sellerResponse.ok ? await sellerResponse.json() : null;
    if (String(seller?.id) !== settings.collector || seller?.site_id !== "MLC" ||
      !Array.isArray(seller?.tags) || !seller.tags.includes("test_user")) {
      return Response.json({ error: "Mercado Pago de prueba aún no está configurado." }, { status: 503 });
    }
    const ids = [...new Set<string>(body.ids)];
    const available = await publicPhotoIds(album.pilot);
    if (ids.some(id => !available.includes(id))) return Response.json({ error: "Alguna foto ya no está disponible." }, { status: 409 });

    const { data: order, error } = await settings.db.rpc("create_photo_checkout", {
      album: album.pilot.album, photos: ids, price: settings.price,
    });
    if (error || typeof order !== "string") throw new Error("Order unavailable");
    const back = checkoutSite + album.href + "/pago";
    const res = await fetch(paymentApi + "/v1/orders", {
      method: "POST",
      headers: { Authorization: "Bearer " + settings.token, "Content-Type": "application/json", "X-Idempotency-Key": order },
      body: JSON.stringify({
        type: "online", processing_mode: "manual",
        total_amount: String(ids.length * settings.price),
        items: [{ title: "Fotografías de " + album.title, quantity: ids.length, unit_price: String(settings.price) }],
        external_reference: order,
        config: { online: { success_url: back, pending_url: back, failure_url: back, auto_return: "approved" } },
        expiration_time: "PT30M",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error("Order unavailable");
    const { id, checkout_url } = await res.json();
    if (!testOrderId.test(id) || typeof checkout_url !== "string") throw new Error("Missing test order");
    const destination = new URL(checkout_url);
    if (destination.protocol !== "https:" || !/^(?:www\.|sandbox\.)?mercadopago\.(?:cl|com(?:\.ar)?)$/.test(destination.hostname)) throw new Error("Invalid redirect");
    return Response.json({ url: destination.href });
  } catch {
    return Response.json({ error: "No pudimos abrir Mercado Pago. Inténtalo nuevamente." }, { status: 502 });
  }
}
