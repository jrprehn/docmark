export function asArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export function pdfBlob(bytes: Uint8Array) {
  return new Blob([asArrayBuffer(bytes)], { type: "application/pdf" });
}

export function copyName(name: string, suffix: string) {
  return name.replace(/\.pdf$/i, "") + ` (${suffix}).pdf`;
}

export function formatSize(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 ** 2).toFixed(1)} MB`;
}
