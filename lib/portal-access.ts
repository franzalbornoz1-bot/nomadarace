import "server-only";
import { redirect } from "next/navigation";
import { portalLogin } from "./portal-auth";
import { portalServerClient } from "./portal-server";
import { chrisPortalEmail, passwordPortalEnabled } from "./portal-environment";

export async function requirePortalMember(superadmin = false) {
  const client = await portalServerClient();
  if (!client) redirect(`${portalLogin}?estado=configuracion`);
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) redirect(portalLogin);
  const isChris = passwordPortalEnabled() && user.email?.toLowerCase() === chrisPortalEmail &&
    user.app_metadata.provider === "email";
  if (!user.email || !user.email_confirmed_at || (user.app_metadata.provider !== "google" && !isChris)) {
    redirect(`${portalLogin}?estado=pendiente`);
  }
  const { data: member, error } = await client.from("portal_members")
    .select("id,email,role,active,created_at,last_login_at")
    .eq("email", user.email.toLowerCase()).eq("active", true).maybeSingle();
  if (error) redirect(`${portalLogin}?estado=configuracion`);
  if (!member || !["admin", "superadmin"].includes(member.role)) redirect(`${portalLogin}?estado=pendiente`);
  if (isChris && member.role !== "admin") redirect(`${portalLogin}?estado=pendiente`);
  if (superadmin && member.role !== "superadmin") redirect("/home-2/panel");
  return { client, user, member };
}
