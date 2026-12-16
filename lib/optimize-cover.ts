import sharp from "sharp";

export async function optimizeCover(bytes: Buffer) {
  if (bytes.length > 600000 || bytes[0] !== 255 || bytes[1] !== 216) throw Error("Formato inválido");
  const image = sharp(bytes, { limitInputPixels: 640 * 640, failOn: "warning" });
  const meta = await image.metadata();
  if (meta.format !== "jpeg" || meta.width !== 640 || meta.height !== 640) throw Error("Dimensiones inválidas");
  for (const quality of [82, 70, 54, 36, 20, 10, 5, 1]) {
    const output = await image.clone().webp({ quality }).toBuffer();
    if (output.length <= 120000) return output;
  }
  throw Error("Portada demasiado pesada");
}
