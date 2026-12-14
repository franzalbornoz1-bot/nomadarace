import { albumIdIsValid } from "@/lib/album-form";
import { fetchPhotoPreview } from "@/lib/photo-pilot";
import { publicPhotoAlbum } from "@/lib/public-photo-album";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const album = publicPhotoAlbum();
  const { id } = await params;
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  if (!album || !albumIdIsValid(id)) return new Response(null, { status: 404, headers });
  try {
    const preview = await fetchPhotoPreview(album.pilot, id);
    if (!preview.ok) {
      return new Response(null, { status: [404, 422].includes(preview.status) ? 404 : 503, headers });
    }
    if (preview.headers.get("content-type") !== "image/jpeg" || !preview.body) {
      return new Response(null, { status: 503, headers });
    }
    return new Response(preview.body, { headers: { ...headers, "Content-Type": "image/jpeg" } });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
