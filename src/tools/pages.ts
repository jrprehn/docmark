import { PDFDocument, degrees } from "pdf-lib";

export async function mergePdfs(files: Uint8Array[]) {
  if (files.length < 1) throw new Error("Choose at least one PDF.");
  const out = await PDFDocument.create();
  for (const bytes of files) {
    let src;
    try {
      src = await PDFDocument.load(bytes, { ignoreEncryption: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (/encrypt/i.test(message) || (error as { name?: string }).name === "EncryptedPDFError") {
        throw new Error("Unlock this PDF first before combining.");
      }
      throw error;
    }
    const pages = await out.copyPages(src, src.getPageIndices());
    for (const page of pages) out.addPage(page);
  }
  return out.save();
}

export async function extractPages(bytes: Uint8Array, pages: number[]) {
  if (!pages.length) throw new Error("Choose at least one page.");
  const src = await PDFDocument.load(bytes);
  const out = await PDFDocument.create();
  const indices = pages.map(n => n - 1);
  if (indices.some(i => i < 0 || i >= src.getPageCount())) throw new Error("That page range isn't in this document.");
  const copied = await out.copyPages(src, indices);
  for (const page of copied) out.addPage(page);
  return out.save();
}

export function parsePageRange(spec: string, pageCount: number) {
  const pages: number[] = [];
  for (const part of spec.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const range = trimmed.match(/^(\d+)\s*-\s*(\d+)$/);
    if (range) {
      const start = Number(range[1]), end = Number(range[2]);
      if (start < 1 || end > pageCount || start > end) throw new Error("That page range isn't in this document.");
      for (let n = start; n <= end; n++) pages.push(n);
    } else if (/^\d+$/.test(trimmed)) {
      const n = Number(trimmed);
      if (n < 1 || n > pageCount) throw new Error("That page range isn't in this document.");
      pages.push(n);
    } else {
      throw new Error("Use page numbers and ranges, like 1-3, 5.");
    }
  }
  if (!pages.length) throw new Error("Choose at least one page.");
  return pages;
}

export async function splitByRange(bytes: Uint8Array, spec: string) {
  const src = await PDFDocument.load(bytes);
  return extractPages(bytes, parsePageRange(spec, src.getPageCount()));
}

export async function insertBlankPage(bytes: Uint8Array, afterPage: number) {
  const doc = await PDFDocument.load(bytes);
  const count = doc.getPageCount();
  if (afterPage < 0 || afterPage > count) throw new Error("Choose where to insert the blank page.");
  const neighbor = doc.getPage(Math.max(0, Math.min(count - 1, afterPage === 0 ? 0 : afterPage - 1)));
  const { width, height } = neighbor.getSize();
  doc.insertPage(afterPage, [width, height]);
  return doc.save();
}

export async function rotatePagesSaved(bytes: Uint8Array, pages: number[], quarterTurns: number) {
  const doc = await PDFDocument.load(bytes);
  const turn = ((quarterTurns % 4) + 4) % 4;
  for (const n of pages) {
    const page = doc.getPage(n - 1);
    page.setRotation(degrees((page.getRotation().angle + turn * 90) % 360));
  }
  return doc.save();
}

export async function deletePagesSaved(bytes: Uint8Array, pages: number[]) {
  const doc = await PDFDocument.load(bytes);
  const remove = new Set(pages);
  if (remove.size >= doc.getPageCount()) throw new Error("Keep at least one page.");
  for (const n of [...remove].sort((a, b) => b - a)) doc.removePage(n - 1);
  return doc.save();
}
