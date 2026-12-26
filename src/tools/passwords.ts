import { qpdfChangePassword, qpdfDecrypt, qpdfEncrypt } from "./qpdf";

export async function protectPdf(bytes: Uint8Array, password: string, ownerPassword?: string) {
  return qpdfEncrypt(bytes, password, ownerPassword || password);
}

export async function unlockPdf(bytes: Uint8Array, password: string) {
  return qpdfDecrypt(bytes, password);
}

export async function changePdfPassword(bytes: Uint8Array, currentPassword: string, nextPassword: string) {
  return qpdfChangePassword(bytes, currentPassword, nextPassword);
}
