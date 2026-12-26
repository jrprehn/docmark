import createModule from "@neslinesli93/qpdf-wasm";
import { isNodeTest, loadWasmBytes } from "./wasm";

interface QpdfFs {
  writeFile(path: string, data: Uint8Array): void;
  readFile(path: string): Uint8Array;
  unlink?(path: string): void;
}

interface QpdfInstance {
  callMain(args: string[]): number;
  FS: QpdfFs;
}

let ready: Promise<QpdfInstance> | null = null;
let chain = Promise.resolve();

async function engine() {
  if (!ready) {
    ready = (async () => {
      let wasmPath = "qpdf.wasm";
      if (isNodeTest()) {
        const { createRequire } = await import("node:module");
        wasmPath = createRequire(import.meta.url).resolve("@neslinesli93/qpdf-wasm/dist/qpdf.wasm");
      } else {
        wasmPath = (await import("@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url")).default;
      }
      const wasmBinary = await loadWasmBytes("@neslinesli93/qpdf-wasm/dist/qpdf.wasm", async () => wasmPath);
      const module = await (createModule as unknown as (opts: Record<string, unknown>) => Promise<QpdfInstance>)({
        wasmBinary,
        noInitialRun: true,
        locateFile: () => wasmPath,
      });
      return module;
    })();
  }
  return ready;
}

function runExclusive<T>(work: () => Promise<T>): Promise<T> {
  const next = chain.then(work, work);
  chain = next.then(() => undefined, () => undefined);
  return next;
}

async function runQpdf(args: string[], input: Uint8Array, output = "/out.pdf"): Promise<Uint8Array> {
  return runExclusive(async () => {
    const qpdf = await engine();
    qpdf.FS.writeFile("/in.pdf", input);
    let status = 0;
    try {
      status = qpdf.callMain([...args, "--", "/in.pdf", output]);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : "qpdf couldn't process this PDF.");
    }
    if (status !== 0) throw new Error("qpdf couldn't process this PDF.");
    const bytes = qpdf.FS.readFile(output);
    try { qpdf.FS.unlink?.("/in.pdf"); qpdf.FS.unlink?.(output); } catch { /* MEMFS cleanup is best-effort. */ }
    return bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  });
}

export async function qpdfCompress(bytes: Uint8Array) {
  return runQpdf(["--compress-streams=y", "--object-streams=generate", "--recompress-flate"], bytes);
}

export async function qpdfEncrypt(bytes: Uint8Array, userPassword: string, ownerPassword = userPassword) {
  if (!userPassword) throw new Error("Enter a password.");
  return runExclusive(async () => {
    const qpdf = await engine();
    qpdf.FS.writeFile("/in.pdf", bytes);
    let status = 0;
    try {
      // The = form keeps passwords that start with "-" from being parsed as qpdf options.
      status = qpdf.callMain([
        "--encrypt",
        `--user-password=${userPassword}`,
        `--owner-password=${ownerPassword || userPassword}`,
        "--bits=256",
        "--",
        "/in.pdf",
        "/out.pdf",
      ]);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : "qpdf couldn't process this PDF.");
    }
    if (status !== 0) throw new Error("qpdf couldn't process this PDF.");
    const out = qpdf.FS.readFile("/out.pdf");
    try {
      qpdf.FS.unlink?.("/in.pdf");
      qpdf.FS.unlink?.("/out.pdf");
    } catch { /* MEMFS cleanup is best-effort. */ }
    return out instanceof Uint8Array ? out : new Uint8Array(out);
  });
}

export async function qpdfDecrypt(bytes: Uint8Array, password: string) {
  if (!password) throw new Error("Enter the current password.");
  try {
    return await runQpdf([`--password=${password}`, "--decrypt"], bytes);
  } catch {
    throw new Error("Couldn't remove the password. Check the password and try again.");
  }
}

export async function qpdfChangePassword(bytes: Uint8Array, currentPassword: string, nextPassword: string) {
  const unlocked = await qpdfDecrypt(bytes, currentPassword);
  return qpdfEncrypt(unlocked, nextPassword);
}
