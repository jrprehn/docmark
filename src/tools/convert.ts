import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import type { PDFDocumentProxy } from "../pdf";

export type ImageInput = { name: string; bytes: Uint8Array; type: string };

function isPng(file: ImageInput) {
  return file.type === "image/png" || /\.png$/i.test(file.name);
}
function isJpeg(file: ImageInput) {
  return file.type === "image/jpeg" || /\.jpe?g$/i.test(file.name);
}

export async function imagesToPdf(files: ImageInput[], options?: { margin?: number; page?: "fit" | "letter" | "a4" }) {
  if (!files.length) throw new Error("Choose at least one image.");
  const doc = await PDFDocument.create();
  const margin = options?.margin ?? 36;
  for (const file of files) {
    if (!isPng(file) && !isJpeg(file)) throw new Error(`“${file.name}” isn't a PNG or JPEG.`);
    const image = isPng(file) ? await doc.embedPng(file.bytes) : await doc.embedJpg(file.bytes);
    let width = image.width, height = image.height;
    if (options?.page === "letter") { width = 612; height = 792; }
    else if (options?.page === "a4") { width = 595.28; height = 841.89; }
    else { width = image.width + margin * 2; height = image.height + margin * 2; }
    const page = doc.addPage([width, height]);
    const maxW = width - margin * 2, maxH = height - margin * 2;
    const scale = Math.min(maxW / image.width, maxH / image.height, 1);
    const drawW = image.width * scale, drawH = image.height * scale;
    page.drawImage(image, { x: (width - drawW) / 2, y: (height - drawH) / 2, width: drawW, height: drawH });
  }
  return doc.save();
}

export async function pdfToImages(
  pdf: PDFDocumentProxy,
  options: { format?: "png" | "jpeg"; dpi?: number; pages?: number[] } = {},
) {
  const format = options.format ?? "jpeg";
  const dpi = options.dpi ?? 144;
  const pages = options.pages ?? Array.from({ length: pdf.numPages }, (_, i) => i + 1);
  const zip = new JSZip();
  const mime = format === "png" ? "image/png" : "image/jpeg";
  for (const n of pages) {
    const page = await pdf.getPage(n);
    const viewport = page.getViewport({ scale: dpi / 72 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, viewport }).promise;
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(result => result ? resolve(result) : reject(new Error("Couldn't export this page as an image.")), mime, 0.86);
    });
    zip.file(`page-${n}.${format === "png" ? "png" : "jpg"}`, blob);
  }
  return zip.generateAsync({ type: "uint8array" });
}
