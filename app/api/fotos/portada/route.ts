import { portalClient } from "@/lib/portal-auth";
import { publicPhotoAlbum } from "@/lib/public-photo-album";

export const dynamic = "force-dynamic";

export async function GET() {
  const album = publicPhotoAlbum();
  const client = portalClient({ getAll: () => [], setAll: () => {} });
  if (!album || !client) return new Response(null, {status:404});
  const { data } = await client.from("albums").select("cover_path").eq("id",album.pilot.album).maybeSingle();
  const cover = data?.cover_path ? (await client.storage.from("album-covers").createSignedUrl(data.cover_path, 600)).data : null;
  return Response.json({ url: cover?.signedUrl ?? null }, {headers:{"Cache-Control":"public, max-age=60"}});
}
