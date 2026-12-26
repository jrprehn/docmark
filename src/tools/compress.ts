import { PDFDocument } from "pdf-lib";
import { pdfium, savePdfium } from "./pdfium";
import { qpdfCompress } from "./qpdf";

export type CompressPreset = "light" | "balanced" | "smallest";

const PRESETS: Record<CompressPreset, { quality: number; maxEdge: number }> = {
  light: { quality: 0.82, maxEdge: 2000 },
  balanced: { quality: 0.62, maxEdge: 1400 },
  smallest: { quality: 0.42, maxEdge: 1000 },
};

function bitmapToImageData(
  heap: Uint8Array,
  buffer: number,
  width: number,
  height: number,
  stride: number,
  format: number,
) {
  const image = new ImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const bpp = format === 1 ? 1 : format === 2 ? 3 : 4;
      const si = buffer + y * stride + x * bpp;
      const di = (y * width + x) * 4;
      if (format === 1) {
        image.data[di] = image.data[di + 1] = image.data[di + 2] = heap[si];
        image.data[di + 3] = 255;
      } else {
        image.data[di] = heap[si + 2];
        image.data[di + 1] = heap[si + 1];
        image.data[di + 2] = heap[si];
        image.data[di + 3] = format === 4 ? heap[si + 3] : 255;
      }
    }
  }
  return image;
}

async function jpegFromBitmap(
  heap: Uint8Array,
  buffer: number,
  width: number,
  height: number,
  stride: number,
  format: number,
  maxEdge: number,
  quality: number,
) {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));
  const src = new OffscreenCanvas(width, height);
  const srcCtx = src.getContext("2d");
  const canvas = new OffscreenCanvas(outW, outH);
  const ctx = canvas.getContext("2d");
  if (!srcCtx || !ctx) return null;
  srcCtx.putImageData(bitmapToImageData(heap, buffer, width, height, stride, format), 0, 0);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(src, 0, 0, outW, outH);
  const blob = await canvas.convertToBlob({ type: "image/jpeg", quality });
  return new Uint8Array(await blob.arrayBuffer());
}

async function recompressImages(bytes: Uint8Array, preset: CompressPreset) {
  if (typeof OffscreenCanvas === "undefined" || typeof ImageData === "undefined") return bytes;
  const m = await pdfium();
  const { quality, maxEdge } = PRESETS[preset];
  const ptr = m.pdfium.wasmExports.malloc(bytes.length);
  if (!ptr) throw new Error("There isn't enough memory to compress this PDF.");
  try {
    m.pdfium.HEAPU8.set(bytes, ptr);
    const doc = m.FPDF_LoadMemDocument(ptr, bytes.length, "");
    if (!doc) throw new Error("Couldn't open this PDF to compress.");
    try {
      const pages = m.FPDF_GetPageCount(doc);
      for (let i = 0; i < pages; i++) {
        const page = m.FPDF_LoadPage(doc, i);
        if (!page) continue;
        try {
          const count = m.FPDFPage_CountObjects(page);
          for (let j = 0; j < count; j++) {
            const obj = m.FPDFPage_GetObject(page, j);
            if (m.FPDFPageObj_GetType(obj) !== 3) continue;
            const bitmap = m.FPDFImageObj_GetBitmap(obj);
            if (!bitmap) continue;
            try {
              const width = m.FPDFBitmap_GetWidth(bitmap);
              const height = m.FPDFBitmap_GetHeight(bitmap);
              if (width * height < 16) continue;
              const jpeg = await jpegFromBitmap(
                m.pdfium.HEAPU8 as Uint8Array,
                m.FPDFBitmap_GetBuffer(bitmap),
                width,
                height,
                m.FPDFBitmap_GetStride(bitmap),
                m.FPDFBitmap_GetFormat(bitmap),
                maxEdge,
                quality,
              );
              if (!jpeg?.length) continue;
              const jpegPtr = m.pdfium.wasmExports.malloc(jpeg.length);
              if (!jpegPtr) continue;
              try {
                m.pdfium.HEAPU8.set(jpeg, jpegPtr);
                m.EPDFImageObj_SetJpeg(doc, page, obj, jpegPtr, jpeg.length);
              } finally {
                m.pdfium.wasmExports.free(jpegPtr);
              }
            } finally {
              m.FPDFBitmap_Destroy(bitmap);
            }
          }
          m.FPDFPage_GenerateContent(page);
        } finally {
          m.FPDF_ClosePage(page);
        }
      }
      return savePdfium(m, doc);
    } finally {
      m.FPDF_CloseDocument(doc);
    }
  } finally {
    m.pdfium.wasmExports.free(ptr);
  }
}

/** Rewrite with object streams even when image recompression is unavailable. */
async function rewriteCompact(bytes: Uint8Array) {
  try {
    return await qpdfCompress(bytes);
  } catch {
    const doc = await PDFDocument.load(bytes);
    return doc.save({ useObjectStreams: true });
  }
}

export async function compressPdf(bytes: Uint8Array, preset: CompressPreset = "balanced") {
  let next = bytes;
  try { next = await recompressImages(bytes, preset); }
  catch { next = bytes; }
  const packed = await rewriteCompact(next);
  return packed.byteLength < bytes.byteLength ? packed : (next.byteLength < bytes.byteLength ? next : packed);
}
