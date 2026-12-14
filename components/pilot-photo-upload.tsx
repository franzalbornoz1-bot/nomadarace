"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
const limit = 12 * 1024 * 1024;

export function PilotPhotoUpload({ album }: { album: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const files = Array.from(input.current?.files ?? []);
    if (!files.length) return;
    setBusy(true);
    setErrors([]);
    const failed: File[] = [];
    const messages: string[] = [];
    let saved = 0;

    try {
      for (const [index, file] of files.entries()) {
        setStatus(`Subiendo foto ${index + 1} de ${files.length}…`);
        try {
          if (!allowedTypes.includes(file.type) || file.size < 1 || file.size > limit) {
            throw new Error("Elige un JPG, PNG o WebP de hasta 12 MB.");
          }
          const authorization = await fetch("/home-2/panel/fotos/autorizar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ album, name: file.name, size: file.size, type: file.type }),
            signal: AbortSignal.timeout(15000),
          });
          const permission = await authorization.json().catch(() => null);
          if (!authorization.ok || !permission?.permit) {
            throw new Error(permission?.error || "No pudimos autorizar la subida. Revisa tu sesión.");
          }
          const result = await fetch(permission.endpoint, {
            method: "PUT",
            headers: { "Content-Type": file.type, "X-Nomada-Permit": permission.permit },
            body: file,
            signal: AbortSignal.timeout(180000),
          });
          const receipt = await result.json().catch(() => null);
          if (!result.ok || !receipt?.id) throw new Error(receipt?.error || "El hosting rechazó la subida.");
          saved++;
        } catch (error) {
          failed.push(file);
          messages.push(`${file.name}: ${error instanceof Error ? error.message : "No se pudo subir la foto."}`);
        }
      }
    } finally {
      if (input.current) {
        const retry = new DataTransfer();
        failed.forEach(file => retry.items.add(file));
        input.current.files = retry.files;
      }
      setBusy(false);
      setErrors(messages);
      setStatus(saved === 1 ? "1 foto guardada." : saved ? `${saved} fotos guardadas.` : "No se guardaron fotos.");
      if (saved) router.refresh();
    }
  }

  return <form onSubmit={upload} className="mt-6 rounded-2xl bg-zinc-50 p-5">
    <label htmlFor="pilot-photos" className="block font-semibold">Elige tus fotos</label>
    <p className="mt-2 text-sm text-zinc-600">JPG, PNG o WebP. Hasta 12 MB por foto y 20 fotos en este álbum de prueba.</p>
    <input id="pilot-photos" ref={input} required multiple disabled={busy} type="file"
      accept="image/jpeg,image/png,image/webp" className="mt-4 block w-full text-sm" />
    <button disabled={busy} className="mt-4 rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white disabled:opacity-60">
      {busy ? "Subiendo…" : "Subir fotos"}
    </button>
    {status && <p role="status" className="mt-4 text-sm">{status}</p>}
    {errors.length > 0 && <ul role="alert" className="mt-3 list-disc space-y-1 pl-5 text-sm text-red-800">
      {errors.map((message, index) => <li key={index} className="break-words">{message}</li>)}
    </ul>}
  </form>;
}
