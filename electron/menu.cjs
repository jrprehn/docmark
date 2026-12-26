const { Menu } = require("electron");

function buildMenu({ isMac, send }) {
  const item = (label, command, accelerator) => ({
    label,
    accelerator,
    click: () => send(command),
  });
  const template = [
    ...(isMac ? [{
      label: "DocMark",
      submenu: [
        { role: "about", label: "About DocMark" },
        { type: "separator" },
        item("Settings…", "settings", "Cmd+,"),
        { type: "separator" },
        { role: "hide" },
        { role: "hideOthers" },
        { role: "unhide" },
        { type: "separator" },
        { role: "quit" },
      ],
    }] : []),
    {
      label: "File",
      submenu: [
        item("Open…", "open", isMac ? "Cmd+O" : "Ctrl+O"),
        item("Open from URL…", "open-url", isMac ? "Cmd+Shift+O" : "Ctrl+Shift+O"),
        item("Open Recent", "open-recent"),
        { type: "separator" },
        item("Save a Copy…", "save-copy", isMac ? "Cmd+S" : "Ctrl+S"),
        item("Save As…", "save-copy", isMac ? "Cmd+Shift+S" : "Ctrl+Shift+S"),
        { type: "separator" },
        item("Combine PDFs…", "combine"),
        item("Images to PDF…", "images-to-pdf"),
        { type: "separator" },
        item("Protect with Password…", "protect"),
        item("Remove Password…", "unlock"),
        { type: "separator" },
        item("Print…", "print", isMac ? "Cmd+P" : "Ctrl+P"),
        item("Document Info", "info"),
        { type: "separator" },
        item("Close", "close", isMac ? "Cmd+W" : "Ctrl+W"),
        ...(!isMac ? [{ type: "separator" }, { role: "quit", label: "Exit" }] : []),
      ],
    },
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" },
        { type: "separator" },
        item("Find…", "find", isMac ? "Cmd+F" : "Ctrl+F"),
        ...(!isMac ? [{ type: "separator" }, item("Settings…", "settings", "Ctrl+,")] : []),
      ],
    },
    {
      label: "View",
      submenu: [
        item("Zoom In", "zoom-in", isMac ? "Cmd+=" : "Ctrl+="),
        item("Zoom Out", "zoom-out", isMac ? "Cmd+-" : "Ctrl+-"),
        item("Actual Size", "zoom-reset", isMac ? "Cmd+0" : "Ctrl+0"),
        { type: "separator" },
        item("Toggle Sidebar", "sidebar", isMac ? "Cmd+\\" : "Ctrl+\\"),
        item("Quick Tasks", "quick-tasks"),
        item("Inspector", "inspector"),
        item("Command Palette", "palette", isMac ? "Cmd+K" : "Ctrl+K"),
      ],
    },
    {
      label: "Insert",
      submenu: [
        item("Text", "tool-text"),
        item("Image…", "insert-image"),
        item("Stamp…", "stamp"),
        item("Signature", "sign"),
      ],
    },
    {
      label: "Pages",
      submenu: [
        item("Organize Pages", "organize"),
        item("Rotate Current Page Right", "rotate-page"),
        item("Insert Blank Page", "insert-blank"),
        item("Extract Pages…", "extract"),
        item("Split by Range…", "split"),
        item("Delete Current Page", "delete-page"),
      ],
    },
    {
      label: "Tools",
      submenu: [
        item("Quick Tasks", "quick-tasks"),
        item("Compress…", "compress"),
        item("Make Searchable", "ocr"),
        item("PDF to Images…", "pdf-to-images"),
        item("Export Text…", "export-text"),
        item("Export Outline…", "export-outline"),
        item("Flatten Form and Annotations", "flatten"),
      ],
    },
    {
      label: "Window",
      submenu: [
        { role: "minimize" },
        { role: "zoom" },
        ...(isMac ? [{ type: "separator" }, { role: "front" }] : [{ role: "close" }]),
      ],
    },
    {
      label: "Help",
      submenu: [
        item("Keyboard Shortcuts", "shortcuts"),
        item("About DocMark", "about"),
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

module.exports = { buildMenu };
