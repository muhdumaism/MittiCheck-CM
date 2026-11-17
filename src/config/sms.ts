/** SMS templates that admins can override per language in Settings (defaults live in messages/<lang>.json → sms.*). */
export const SMS_TEMPLATE_KEYS = ["booking_confirmed", "reminder", "sample_collected", "report_ready"] as const;
export type SmsTemplateKey = (typeof SMS_TEMPLATE_KEYS)[number];
