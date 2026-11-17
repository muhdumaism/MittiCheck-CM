import QRCode from "qrcode";

export function appUrl(path = "") {
  return `${(process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "")}${path}`;
}

export function verifyUrl(code: string) {
  return appUrl(`/verify/${code}`);
}

export async function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#1F1B16", light: "#FFFFFF" } });
}

export async function qrPngDataUrl(text: string, width = 240): Promise<string> {
  return QRCode.toDataURL(text, { margin: 1, width, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#FFFFFF" } });
}
