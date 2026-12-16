import Link from "next/link";
import { notFound } from "next/navigation";
import { publicPhotoAlbum } from "@/lib/public-photo-album";

export default function PaymentReturnPage() {
  const album = publicPhotoAlbum();
  if (!album) notFound();
  return <main className="mx-auto max-w-lg px-5 py-16">
    <h1 className="text-3xl font-bold">Regreso de Mercado Pago</h1>
    <p className="mt-4 text-zinc-600">Consulta el estado en el comprobante de Mercado Pago. El pedido aparece en Ventas cuando el proveedor confirma el pago.</p>
    <Link href={album.href} className="mt-6 inline-flex rounded-xl bg-orange-700 px-5 py-3 font-semibold text-white">Volver al álbum</Link>
  </main>;
}
