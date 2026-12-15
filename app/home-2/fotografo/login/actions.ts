"use server";

import { redirect } from "next/navigation";
import { portalLogin, portalPanel } from "@/lib/portal-auth";
import { chrisPortalEmail, passwordPortalEnabled } from "@/lib/portal-environment";
import { portalServerClient } from "@/lib/portal-server";

export async function signInAsChris(form: FormData) {
  const username = form.get("username");
  const password = form.get("password");
  if (!passwordPortalEnabled() || username !== "Chris" ||
      typeof password !== "string" || !password || password.length > 128) {
    redirect(`${portalLogin}?metodo=usuario&estado=credenciales`);
  }

  const client = await portalServerClient(true);
  if (!client) redirect(`${portalLogin}?metodo=usuario&estado=configuracion`);
  const { error } = await client.auth.signInWithPassword({ email: chrisPortalEmail, password });
  if (error) redirect(`${portalLogin}?metodo=usuario&estado=credenciales`);
  const { error: accessError } = await client.rpc("record_portal_login");
  if (accessError) {
    await client.auth.signOut({ scope: "local" });
    redirect(`${portalLogin}?metodo=usuario&estado=pendiente`);
  }
  redirect(portalPanel);
}
