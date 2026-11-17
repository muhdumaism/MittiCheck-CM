import type { SmsMessage, SmsProvider } from "./types";

/**
 * MSG91 provider (stub). Uses the MSG91 Flow API. In India, transactional SMS
 * must use DLT-registered templates: create one flow per template name in
 * MSG91 and map them with MSG91_TEMPLATE_<NAME> env vars (for example
 * MSG91_TEMPLATE_OTP, MSG91_TEMPLATE_BOOKING_CONFIRMED). MSG91_TEMPLATE_ID is
 * the fallback. Not exercised in tests; verify against your MSG91 account.
 */
export class Msg91SmsProvider implements SmsProvider {
  readonly name = "msg91";
  private authKey: string;
  private senderId: string;

  constructor() {
    const authKey = process.env.MSG91_AUTH_KEY;
    if (!authKey) throw new Error("MSG91_AUTH_KEY is not set");
    this.authKey = authKey;
    this.senderId = process.env.MSG91_SENDER_ID ?? "MITTIC";
  }

  async send(msg: SmsMessage): Promise<void> {
    const templateId = process.env[`MSG91_TEMPLATE_${msg.template.toUpperCase()}`] ?? process.env.MSG91_TEMPLATE_ID;
    if (!templateId) throw new Error(`No MSG91 template configured for "${msg.template}"`);
    const vars = Object.fromEntries(Object.entries(msg.vars ?? {}).map(([k, v]) => [k, String(v)]));
    const res = await fetch("https://control.msg91.com/api/v5/flow/", {
      method: "POST",
      headers: { authkey: this.authKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ template_id: templateId, sender: this.senderId, short_url: "0", recipients: [{ mobiles: `91${msg.to}`, ...vars }] }),
    });
    if (!res.ok) throw new Error(`MSG91 send failed: ${res.status}`);
  }
}
