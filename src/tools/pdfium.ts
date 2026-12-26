import { init, type WrappedPdfiumModule } from "@embedpdf/pdfium";
import { loadWasmBytes } from "./wasm";

let ready: Promise<WrappedPdfiumModule> | null = null;

export async function pdfium() {
  if (!ready) {
    ready = (async () => {
      const wasmBinary = await loadWasmBytes("@embedpdf/pdfium/pdfium.wasm", async () => {
        const url = await import("@embedpdf/pdfium/pdfium.wasm?url");
        return url.default;
      });
      const engine = await init({ wasmBinary: wasmBinary.buffer.slice(wasmBinary.byteOffset, wasmBinary.byteOffset + wasmBinary.byteLength) as ArrayBuffer });
      engine.PDFiumExt_Init();
      return engine;
    })();
  }
  return ready;
}

export function withPdfiumDoc<T>(m: WrappedPdfiumModule, bytes: Uint8Array, password: string, use: (doc: number) => T): T {
  const ptr = m.pdfium.wasmExports.malloc(bytes.length);
  if (!ptr) throw new Error("There isn't enough memory to edit this PDF.");
  try {
    m.pdfium.HEAPU8.set(bytes, ptr);
    const doc = m.FPDF_LoadMemDocument(ptr, bytes.length, password);
    if (!doc) throw new Error(password ? "Couldn't open this PDF with that password." : "Couldn't open this PDF.");
    try { return use(doc); }
    finally { m.FPDF_CloseDocument(doc); }
  } finally {
    m.pdfium.wasmExports.free(ptr);
  }
}

export function savePdfium(m: WrappedPdfiumModule, doc: number) {
  const writer = m.PDFiumExt_OpenFileWriter();
  if (!writer) throw new Error("Couldn't write this PDF.");
  try {
    if (!m.FPDF_SaveAsCopy(doc, writer, 2)) throw new Error("Couldn't write this PDF.");
    const size = m.PDFiumExt_GetFileWriterSize(writer);
    const ptr = m.pdfium.wasmExports.malloc(size);
    if (!ptr) throw new Error("There isn't enough memory to write this PDF.");
    try {
      if (m.PDFiumExt_GetFileWriterData(writer, ptr, size) !== size) throw new Error("Couldn't read the written PDF.");
      return (m.pdfium.HEAPU8 as Uint8Array).slice(ptr, ptr + size);
    } finally {
      m.pdfium.wasmExports.free(ptr);
    }
  } finally {
    m.PDFiumExt_CloseFileWriter(writer);
  }
}
