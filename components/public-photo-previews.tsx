"use client";

import { useState } from "react";

function PhotoPreview({ src, position }: { src: string; position: number }) {
  const [failed, setFailed] = useState(false);
  return <li onContextMenu={event => event.preventDefault()}
    className="relative grid min-h-52 place-items-center overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 [touch-action:pan-y_pinch-zoom] [-webkit-touch-callout:none]">
    {failed ? <span className="p-4 text-center text-sm text-zinc-600">Vista previa no disponible</span> :
      <img src={src} alt={`Fotografía ${position} del álbum`} loading={position <= 2 ? "eager" : "lazy"}
        decoding="async" draggable={false} onError={() => setFailed(true)}
        className="pointer-events-none block max-h-96 w-full select-none object-contain [-webkit-user-drag:none]" />}
  </li>;
}

export function PublicPhotoPreviews({ sources }: { sources: string[] }) {
  return <ul aria-label="Fotografías de la carrera" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {sources.map((src, index) => <PhotoPreview key={src} src={src} position={index + 1} />)}
  </ul>;
}
