import { ConsoleSmsProvider } from "./console";
import { Msg91SmsProvider } from "./msg91";
import type { SmsMessage, SmsProvider } from "./types";

export type { SmsProvider, SmsMessage } from "./types";

let provider: SmsProvider | null = null;

export function getSmsProvider(): SmsProvider {
  if (provider) return provider;
  provider = process.env.SMS_PROVIDER === "msg91" ? new Msg91SmsProvider() : new ConsoleSmsProvider();
  return provider;
}

/** OTP codes are shown in the UI only with the console provider outside production, or when explicitly enabled for a demo. */
export function revealOtpInUi(): boolean {
  if (getSmsProvider().name !== "console") return false;
  return process.env.NODE_ENV !== "production" || process.env.SHOW_DEV_OTP === "1" || process.env.E2E === "1";
}

/** Never let an SMS failure break the user's action. */
export async function sendSmsSafe(msg: SmsMessage): Promise<boolean> {
  try {
    await getSmsProvider().send(msg);
    return true;
  } catch (err) {
    console.error("[sms] send failed", err);
    return false;
  }
}
