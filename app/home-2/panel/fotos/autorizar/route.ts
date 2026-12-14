import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requirePortalMember } from "@/lib/portal-access";
import { photoFormats, photoPermit, photoPilot, photoSizeLimit } from "@/lib/photo-pilot";

export async function POST(request: NextRequest) {
  const { client, user } = await requirePortalMember();
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Origen no autorizado." }, { status: 403 });
  }

  const raw = await request.json().catch(() => null);
  const { album, name, size, type } = raw || {};
  if (typeof album !== "string" || typeof name !== "string" || !name.trim() ||
      !Number.isInteger(size) || size < 1 || size > photoSizeLimit || !photoFormats.includes(type)) {
    return NextResponse.json({ error: "Selecciona una imagen JPG, PNG o WebP de hasta 12 MB." }, { status: 400 });
  }
  const pilot = photoPilot(album);
  if (!pilot) return NextResponse.json({ error: "La carga no está habilitada para este álbum." }, { status: 404 });
  const { data, error } = await client.from("albums").select("id").eq("id", pilot.album).maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Álbum no disponible." }, { status: 404 });

  const cleanName = name.replace(/[\x00-\x1f\x7f]/g, "").trim();
  if (!cleanName || Buffer.byteLength(cleanName) > 240) {
    return NextResponse.json({ error: "Acorta el nombre del archivo e inténtalo nuevamente." }, { status: 400 });
  }
  const permit = photoPermit(pilot, { op: "write", id: randomUUID(), name: cleanName, size, type, user: user.id });
  return NextResponse.json({ endpoint: pilot.url, permit }, { headers: { "Cache-Control": "private, no-store" } });
}
