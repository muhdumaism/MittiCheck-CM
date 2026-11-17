import type { SmsMessage, SmsProvider } from "./types";

/** Default provider: prints messages to the server console. No paid service needed. */
export class ConsoleSmsProvider implements SmsProvider {
  readonly name = "console";
  static outbox: SmsMessage[] = [];

  async send(msg: SmsMessage): Promise<void> {
    ConsoleSmsProvider.outbox.push(msg);
    if (ConsoleSmsProvider.outbox.length > 200) ConsoleSmsProvider.outbox.shift();
    console.info(`[sms:console] to=${msg.to} template=${msg.template}\n  ${msg.body}`);
  }
}
