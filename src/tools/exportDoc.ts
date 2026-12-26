import type { PDFDocumentProxy } from "../pdf";
import type { OutlineItem } from "../pdf";

export async function exportPlainText(pdf: PDFDocumentProxy, pages?: number[]) {
  const selected = pages ?? Array.from({ length: pdf.numPages }, (_, i) => i + 1);
  const parts: string[] = [];
  for (const n of selected) {
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    const line = content.items.map(item => ("str" in item ? item.str : "")).join(" ").replace(/\s+/g, " ").trim();
    parts.push(`--- Page ${n} ---\n${line}`);
  }
  return parts.join("\n\n");
}

function outlineLines(items: OutlineItem[], depth = 0): string[] {
  const lines: string[] = [];
  for (const item of items) {
    lines.push(`${"  ".repeat(depth)}${item.title || "Untitled"}`);
    if (item.items?.length) lines.push(...outlineLines(item.items, depth + 1));
  }
  return lines;
}

export async function exportOutline(pdf: PDFDocumentProxy, format: "text" | "json" | "markdown" = "markdown") {
  const outline = ((await pdf.getOutline()) as OutlineItem[] | null) ?? [];
  if (format === "json") return JSON.stringify(outline, null, 2);
  const lines = outlineLines(outline);
  if (!lines.length) return format === "markdown" ? "_This document has no outline._\n" : "This document has no outline.\n";
  if (format === "text") return lines.join("\n") + "\n";
  return lines.map(line => {
    const depth = line.match(/^ */)?.[0].length ?? 0;
    return `${"  ".repeat(depth / 2)}- ${line.trim()}`;
  }).join("\n") + "\n";
}
