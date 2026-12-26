import { pdfium, savePdfium, withPdfiumDoc } from "./pdfium";

/** Bake annotations and form fields into page content with PDFium. */
export async function flattenPdf(bytes: Uint8Array, password = "") {
  const m = await pdfium();
  return withPdfiumDoc(m, bytes, password, (doc) => {
    const info = m.PDFiumExt_OpenFormFillInfo();
    const form = info ? m.PDFiumExt_InitFormFillEnvironment(doc, info) : 0;
    try {
      const pages = m.FPDF_GetPageCount(doc);
      for (let i = 0; i < pages; i++) {
        const page = m.FPDF_LoadPage(doc, i);
        if (!page) throw new Error("Couldn't open a page to flatten.");
        try {
          const result = m.FPDFPage_Flatten(page, 0);
          if (result === 0) throw new Error("Couldn't flatten this page.");
          m.FPDFPage_GenerateContent(page);
        } finally {
          m.FPDF_ClosePage(page);
        }
      }
      return savePdfium(m, doc);
    } finally {
      if (form) m.PDFiumExt_ExitFormFillEnvironment(form);
      if (info) m.PDFiumExt_CloseFormFillInfo(info);
    }
  });
}
