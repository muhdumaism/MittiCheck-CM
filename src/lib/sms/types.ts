export interface SmsMessage {
  to: string; // 10-digit Indian mobile number
  body: string;
  /** Logical template name, e.g. "otp", "booking_confirmed" (used by DLT providers). */
  template: string;
  vars?: Record<string, string | number>;
}

export interface SmsProvider {
  readonly name: string;
  send(msg: SmsMessage): Promise<void>;
}
