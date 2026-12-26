import { describe, expect, it } from "vitest";
import { createMenuBridge } from "./menuBridge";

describe("createMenuBridge", () => {
  it("runs the latest Save and Print handlers after page or OCR state changes", () => {
    const bridge = createMenuBridge();
    const seen: string[] = [];
    bridge.setHandlers({
      "save-copy": () => seen.push("save-original"),
      print: () => seen.push("print-original"),
    });
    bridge.setHandlers({
      "save-copy": () => seen.push("save-organized-ocr"),
      print: () => seen.push("print-organized-ocr"),
    });
    bridge.dispatch("save-copy");
    bridge.dispatch("print");
    expect(seen).toEqual(["save-organized-ocr", "print-organized-ocr"]);
  });
});
