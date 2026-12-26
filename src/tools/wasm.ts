type NodeProcess = { versions?: { node?: string } };

function isNode() {
  return !!(globalThis as { process?: NodeProcess }).process?.versions?.node && typeof window === "undefined";
}

/** Load a WASM binary in Node tests or in the Vite renderer. */
export async function loadWasmBytes(packageExport: string, browserUrl: () => Promise<string>): Promise<Uint8Array> {
  if (isNode()) {
    const { readFile } = await import("node:fs/promises");
    const { createRequire } = await import("node:module");
    return new Uint8Array(await readFile(createRequire(import.meta.url).resolve(packageExport)));
  }
  const url = await browserUrl();
  const response = await fetch(url);
  if (!response.ok) throw new Error("Couldn't load a required PDF engine.");
  return new Uint8Array(await response.arrayBuffer());
}

export function isNodeTest() {
  return isNode();
}
