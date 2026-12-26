declare module "@neslinesli93/qpdf-wasm" {
  const createModule: (options?: Record<string, unknown>) => Promise<{
    callMain(args: string[]): number;
    FS: {
      writeFile(path: string, data: Uint8Array): void;
      readFile(path: string): Uint8Array;
      unlink?(path: string): void;
    };
  }>;
  export default createModule;
}

declare module "@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url" {
  const url: string;
  export default url;
}

declare module "@embedpdf/pdfium/pdfium.wasm?url" {
  const url: string;
  export default url;
}
