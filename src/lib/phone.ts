/** Normalise Indian mobile numbers to 10 digits ("98765 43210", "+91-9876543210" → "9876543210"). */
export function normalizePhone(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

/** "98•••••210" style mask for public pages. */
export function maskPhone(phone: string): string {
  return phone.length === 10 ? `${phone.slice(0, 2)}${"•".repeat(5)}${phone.slice(7)}` : "••••••••••";
}

export function formatPhone(phone: string): string {
  return phone.length === 10 ? `+91 ${phone.slice(0, 5)} ${phone.slice(5)}` : phone;
}
