import { z } from "zod";
import { PARAMETER_KEYS } from "@/config/soil-ranges";
import { CROP_KEYS } from "@/config/crops";
import { normalizePhone } from "@/lib/phone";

// Error messages are message keys under "errors.fields" so forms show them in the user's language.

export const phoneSchema = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "phone" });
      return z.NEVER;
    }
    return n;
  });

export const otpSchema = z.string().regex(/^\d{6}$/, "otp");

export const profileSchema = z.object({
  name: z.string().trim().min(2, "name").max(80, "name"),
  village: z.string().trim().min(2, "village").max(80, "village"),
  district: z.string().trim().min(2, "district").max(80, "district"),
  state: z.string().trim().max(80).optional().or(z.literal("")),
  language: z.string().min(2).max(5),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const IRRIGATIONS = ["RAINFED", "CANAL", "BOREWELL", "OPEN_WELL", "DRIP", "SPRINKLER"] as const;

export const farmSchema = z.object({
  label: z.string().trim().min(2, "farmLabel").max(60, "farmLabel"),
  surveyNumber: z.string().trim().max(40).optional().or(z.literal("")),
  village: z.string().trim().min(2, "village").max(80, "village"),
  areaAcres: z.coerce.number({ message: "area" }).min(0.05, "area").max(500, "area"),
  irrigation: z.enum(IRRIGATIONS, { message: "irrigation" }),
  lastCrop: z.string().trim().max(60).optional().or(z.literal("")),
});
export type FarmInput = z.infer<typeof farmSchema>;
export type FarmFormValues = z.input<typeof farmSchema>;

export const cropSchema = z.enum(CROP_KEYS as [string, ...string[]], { message: "crop" });

export const bookingSchema = z.object({
  farmId: z.string().min(1, "farm"),
  testTypeId: z.string().min(1, "testType"),
  slotId: z.string().min(1, "slot"),
  plannedCrop: cropSchema,
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});
export type BookingInput = z.infer<typeof bookingSchema>;

const optionalNumber = z.preprocess((v) => (v === "" || v === null || v === undefined ? undefined : Number(v)), z.number({ message: "number" }).finite("number").min(0, "number").optional());

export const resultValuesSchema = z.object(Object.fromEntries(PARAMETER_KEYS.map((k) => [k, optionalNumber])) as Record<(typeof PARAMETER_KEYS)[number], typeof optionalNumber>);

export const resultSchema = z.object({
  bookingId: z.string().min(1),
  values: resultValuesSchema,
  remarks: z.string().trim().max(500).optional().or(z.literal("")),
});

export const sampleSchema = z.object({
  bookingId: z.string().min(1),
  depthCm: z.coerce.number().int().min(5, "depth").max(60, "depth"),
  condition: z.enum(["NORMAL", "MOIST", "DRY", "CONTAMINATED"]),
});

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "time");

export const labSchema = z
  .object({
    name: z.string().trim().min(3, "name").max(120),
    code: z.string().trim().toUpperCase().regex(/^[A-Z]{2,5}$/, "labCode"),
    address: z.string().trim().min(5, "address").max(200),
    district: z.string().trim().min(2, "district").max(80),
    state: z.string().trim().min(2, "state").max(80),
    phone: z.string().trim().regex(/^[0-9+\- ]{8,15}$/, "landline"),
    openTime: hhmm,
    closeTime: hhmm,
    isActive: z.coerce.boolean().default(true),
  })
  .refine((v) => v.openTime < v.closeTime, { path: ["closeTime"], message: "timeOrder" });

export const testTypeSchema = z.object({
  name: z.string().trim().min(3, "name").max(120),
  nameHi: z.string().trim().min(2, "name").max(120),
  description: z.string().trim().min(5, "description").max(400),
  descriptionHi: z.string().trim().max(400).optional().or(z.literal("")),
  price: z.coerce.number().int().min(0, "price").max(100000, "price"),
  turnaroundDays: z.coerce.number().int().min(1, "turnaround").max(60, "turnaround"),
  parameters: z.array(z.enum(PARAMETER_KEYS)).min(1, "parameters"),
  isActive: z.coerce.boolean().default(true),
});

export const slotTemplateSchema = z
  .object({
    labId: z.string().min(1),
    weekdays: z.array(z.coerce.number().int().min(0).max(6)).min(1, "weekdays"),
    sessions: z
      .array(z.object({ start: hhmm, end: hhmm }))
      .min(1, "sessions")
      .refine((s) => s.every((x) => x.start < x.end), "timeOrder"),
    capacity: z.coerce.number().int().min(1, "capacity").max(200, "capacity"),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date"),
    weeks: z.coerce.number().int().min(1, "weeks").max(12, "weeks"),
  });

export const staffSchema = z.object({
  name: z.string().trim().min(2, "name").max(80),
  phone: phoneSchema,
  labId: z.string().min(1, "lab"),
  role: z.enum(["STAFF", "ADMIN"]).default("STAFF"),
});
