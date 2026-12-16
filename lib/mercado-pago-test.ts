import "server-only";
import { createClient } from "@supabase/supabase-js";
import { passwordPortalEnabled } from "./portal-environment";

export function testPhotoPrice() {
  const price = Number(process.env.NOMADA_TEST_PHOTO_PRICE_CLP);
  return Number.isInteger(price) && price >= 1 && price <= 1000000 ? price : null;
}

export function mercadoPagoTest() {
  const token = process.env.MERCADOPAGO_TEST_ACCESS_TOKEN;
  const secret = process.env.MERCADOPAGO_TEST_WEBHOOK_SECRET;
  const collector = process.env.MERCADOPAGO_TEST_COLLECTOR_ID;
  const price = testPhotoPrice();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!passwordPortalEnabled() || !token?.match(/^(?:APP_USR|TEST)-/) || !secret || !collector?.match(/^\d+$/) ||
    !price || !key || !url) return null;
  return { token, secret, collector, price, db: createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) };
}

export const checkoutSite = "https://develop.nomadarace.cl";
export const paymentApi = "https://api.mercadopago.com";
