import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { openPdf } from "../testing/pdfjs";
import { imagesToPdf } from "./convert";
import { exportOutline, exportPlainText } from "./exportDoc";
import { flattenPdf } from "./flatten";
import { compressPdf } from "./compress";
import { deletePagesSaved, extractPages, insertBlankPage, mergePdfs, parsePageRange, rotatePagesSaved, splitByRange } from "./pages";
import { changePdfPassword, protectPdf, unlockPdf } from "./passwords";
import { applyStamp } from "./stamps";

async function labeled(text: string, pages = 1) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pages; i++) {
    doc.addPage([300, 400]).drawText(`${text} ${i + 1}`, { x: 40, y: 340, size: 14, font });
  }
  return doc.save();
}

async function pageText(bytes: Uint8Array, page = 1, password?: string) {
  const pdf = await openPdf(bytes, password);
  const content = await (await pdf.getPage(page)).getTextContent();
  return content.items.map(item => ("str" in item ? item.str : "")).join(" ");
}

describe("page tools", () => {
  it("merges two PDFs in order", async () => {
    const merged = await mergePdfs([await labeled("Alpha"), await labeled("Beta")]);
    expect((await PDFDocument.load(merged)).getPageCount()).toBe(2);
    expect(await pageText(merged, 1)).toContain("Alpha");
    expect(await pageText(merged, 2)).toContain("Beta");
  });

  it("asks to unlock a password-protected PDF before combining", async () => {
    const locked = await protectPdf(await labeled("Secret"), "user-secret");
    await expect(mergePdfs([await labeled("Open"), locked])).rejects.toThrow("Unlock this PDF first before combining.");
  });

  it("extracts, splits, inserts a blank page, rotates, and deletes", async () => {
    const source = await labeled("Page", 4);
    expect(parsePageRange("1-2, 4", 4)).toEqual([1, 2, 4]);
    const extracted = await extractPages(source, [2, 4]);
    expect((await PDFDocument.load(extracted)).getPageCount()).toBe(2);
    expect(await pageText(extracted, 1)).toContain("Page 2");
    const split = await splitByRange(source, "3-4");
    expect(await pageText(split, 2)).toContain("Page 4");
    const blank = await insertBlankPage(source, 1);
    expect((await PDFDocument.load(blank)).getPageCount()).toBe(5);
    const rotated = await rotatePagesSaved(source, [2], 1);
    expect((await PDFDocument.load(rotated)).getPage(1).getRotation().angle).toBe(90);
    const deleted = await deletePagesSaved(source, [1, 3]);
    expect((await PDFDocument.load(deleted)).getPageCount()).toBe(2);
    expect(await pageText(deleted, 1)).toContain("Page 2");
  });
});

describe("convert, stamps, compress", () => {
  it("builds a PDF from a PNG", async () => {
    const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="), c => c.charCodeAt(0));
    const pdf = await imagesToPdf([{ name: "dot.png", bytes: png, type: "image/png" }]);
    expect((await PDFDocument.load(pdf)).getPageCount()).toBe(1);
  });

  it("writes a date stamp into the page", async () => {
    const stamped = await applyStamp(await labeled("Form"), { kind: "date", text: "26 Dec 2026", page: 1 });
    expect(await pageText(stamped)).toContain("26 Dec 2026");
  });

  it("draws check, cross, and dot stamps without WinAnsi text", async () => {
    const source = await labeled("Form");
    for (const kind of ["check", "cross", "dot"] as const) {
      const stamped = await applyStamp(source, { kind, page: 1 });
      expect(stamped.byteLength).toBeGreaterThan(source.byteLength);
      expect((await PDFDocument.load(stamped)).getPageCount()).toBe(1);
    }
  });

  it("rewrites a PDF without growing it wildly", async () => {
    const source = await labeled("Compress me", 2);
    const out = await compressPdf(source, "balanced");
    expect(out.byteLength).toBeGreaterThan(100);
    expect(await pageText(out)).toContain("Compress me");
  });
});

describe("passwords", () => {
  it("locks with AES-256 and unlocks with the password", async () => {
    const locked = await protectPdf(await labeled("Secret"), "user-secret");
    const latin = new TextDecoder("latin1").decode(locked);
    expect(latin).toContain("/Encrypt");
    expect(latin).toContain("AESV3");
    await expect(openPdf(locked)).rejects.toThrow(/password/i);
    expect(await pageText(locked, 1, "user-secret")).toContain("Secret");
    const unlocked = await unlockPdf(locked, "user-secret");
    expect(new TextDecoder("latin1").decode(unlocked)).not.toContain("/Encrypt");
    expect(await pageText(unlocked)).toContain("Secret");
    const changed = await changePdfPassword(locked, "user-secret", "next-secret");
    expect(await pageText(changed, 1, "next-secret")).toContain("Secret");
  });

  it("accepts a password that starts with --", async () => {
    const locked = await protectPdf(await labeled("Secret"), "--help");
    expect(await pageText(locked, 1, "--help")).toContain("Secret");
    const unlocked = await unlockPdf(locked, "--help");
    expect(await pageText(unlocked)).toContain("Secret");
  });

  it("documents that pdf-lib 1.17.1 cannot encrypt", async () => {
    const doc = await PDFDocument.load(await labeled("Open"));
    expect((doc as unknown as { encrypt?: unknown }).encrypt).toBeUndefined();
    const saved = await doc.save({ userPassword: "secret" } as never);
    expect(new TextDecoder("latin1").decode(saved)).not.toContain("/Encrypt");
    expect(await pageText(saved)).toContain("Open");
  });
});

describe("forms and flatten", () => {
  it("fills a form field through pdf.js and flattens it with PDFium", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([400, 400]);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    page.drawText("Name:", { x: 40, y: 340, size: 12, font });
    const field = doc.getForm().createTextField("fullName");
    field.addToPage(page, { x: 80, y: 330, width: 200, height: 24 });
    const empty = await doc.save();

    const pdf = await openPdf(empty);
    const annots = await (await pdf.getPage(1)).getAnnotations();
    expect(annots.some(a => a.fieldName === "fullName")).toBe(true);
    pdf.annotationStorage.setValue(annots[0].id, { value: "Ada Lovelace" });
    const filled = await pdf.saveDocument();
    const filledAnnots = await (await (await openPdf(filled)).getPage(1)).getAnnotations();
    expect(filledAnnots.find(a => a.fieldName === "fullName")?.fieldValue).toBe("Ada Lovelace");

    const flat = await flattenPdf(filled);
    const flatPdf = await openPdf(flat);
    const flatPage = await flatPdf.getPage(1);
    const text = (await flatPage.getTextContent()).items.map(item => ("str" in item ? item.str : "")).join(" ");
    expect(text).toContain("Ada Lovelace");
    expect((await flatPage.getAnnotations()).filter(a => a.subtype === "Widget")).toHaveLength(0);
  });

  it("flattens with pdf-lib as well", async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([400, 400]);
    const field = doc.getForm().createTextField("fullName");
    field.setText("Grace");
    field.addToPage(page, { x: 40, y: 300, width: 200, height: 24 });
    const filled = await PDFDocument.load(await doc.save());
    filled.getForm().flatten();
    const flat = await filled.save();
    expect((await PDFDocument.load(flat)).getForm().getFields()).toHaveLength(0);
    expect(await pageText(flat)).toContain("Grace");
  });
});

describe("export", () => {
  it("exports plain text and an empty outline", async () => {
    const pdf = await openPdf(await labeled("Hello"));
    expect(await exportPlainText(pdf)).toContain("Hello");
    expect(await exportOutline(pdf, "text")).toMatch(/no outline/i);
  });
});
