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
    const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const res = await fetch(`${paymentApi}/checkout/preferences`, {
      method: "POST",
      headers: { Authorization: `Bearer ${settings.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [{ id: album.pilot.album, title: `Fotografías de ${album.title}`, quantity: ids.length, unit_price: settings.price, currency_id: "CLP" }],
        external_reference: order,
        back_urls: { success: back, pending: back, failure: back },
        auto_return: "approved",
        expires: true,
        expiration_date_to: expires,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error("Preference unavailable");
    const { init_point } = await res.json();
    if (typeof init_point !== "string") throw new Error("Missing redirect");
    const destination = new URL(init_point);
    if (destination.protocol !== "https:" || !/^(?:www\.|sandbox\.)?mercadopago\.(?:cl|com(?:\.ar)?)$/.test(destination.hostname)) throw new Error("Invalid redirect");
    return Response.json({ url: destination.href });
  } catch {
    return Response.json({ error: "No pudimos abrir Mercado Pago. Inténtalo nuevamente." }, { status: 502 });
  }
}
