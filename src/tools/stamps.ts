import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type StampKind = "date" | "check" | "cross" | "dot" | "approved" | "paid" | "copy" | "draft" | "text";

const PRESETS: Record<Exclude<StampKind, "date" | "check" | "cross" | "dot" | "text">, string> = {
  approved: "APPROVED",
  paid: "PAID",
  copy: "COPY",
  draft: "DRAFT",
};

export async function applyStamp(bytes: Uint8Array, options: {
  kind: StampKind;
  text?: string;
  page?: number;
  x?: number;
  y?: number;
  size?: number;
}) {
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const pageNumber = options.page ?? 1;
  const page = doc.getPage(pageNumber - 1);
  const { width, height } = page.getSize();
  const size = options.size ?? 18;
  const label = options.kind === "date" ? (options.text || new Date().toLocaleDateString())
    : options.kind === "check" ? "✓"
    : options.kind === "cross" ? "✗"
    : options.kind === "dot" ? "●"
    : options.kind === "text" ? (options.text || "Text")
    : PRESETS[options.kind];
  const x = options.x ?? 48;
  const y = options.y ?? height - 64;
  if (options.kind === "approved" || options.kind === "paid" || options.kind === "copy" || options.kind === "draft") {
    const textWidth = font.widthOfTextAtSize(label, size);
    page.drawRectangle({
      x: x - 8, y: y - 8, width: textWidth + 16, height: size + 14,
      borderColor: rgb(0.75, 0.15, 0.12), borderWidth: 2, color: rgb(1, 1, 1), opacity: 0.85,
    });
    page.drawText(label, { x, y, size, font, color: rgb(0.75, 0.15, 0.12) });
  } else {
    page.drawText(label, { x, y: Math.min(y, height - size - 12), size, font, color: rgb(0.12, 0.12, 0.12) });
  }
  void width;
  return doc.save();
}
