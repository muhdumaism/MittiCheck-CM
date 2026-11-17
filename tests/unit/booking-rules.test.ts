import { describe, expect, it } from "vitest";
import { canFarmerChange, canTransition, nextStatus } from "@/lib/booking/rules";
import { normalizePhone, maskPhone } from "@/lib/phone";
import { addDays, istDate, istInstant, weekStart } from "@/lib/time";

describe("status transitions", () => {
  it("only moves forward one step", () => {
    expect(canTransition("BOOKED", "SAMPLE_COLLECTED")).toBe(true);
    expect(canTransition("SAMPLE_COLLECTED", "IN_TESTING")).toBe(true);
    expect(canTransition("IN_TESTING", "REPORT_READY")).toBe(true);
    expect(canTransition("BOOKED", "IN_TESTING")).toBe(false);
    expect(canTransition("IN_TESTING", "SAMPLE_COLLECTED")).toBe(false);
    expect(canTransition("REPORT_READY", "BOOKED")).toBe(false);
    expect(nextStatus("IN_TESTING")).toBe("REPORT_READY");
    expect(nextStatus("REPORT_READY")).toBeNull();
  });

  it("allows CANCELLED and NO_SHOW only from BOOKED", () => {
    expect(canTransition("BOOKED", "CANCELLED")).toBe(true);
    expect(canTransition("BOOKED", "NO_SHOW")).toBe(true);
    expect(canTransition("SAMPLE_COLLECTED", "CANCELLED")).toBe(false);
    expect(canTransition("IN_TESTING", "NO_SHOW")).toBe(false);
    expect(canTransition("CANCELLED", "BOOKED")).toBe(false);
  });

  it("lets farmers change until 2 hours before the slot", () => {
    const start = new Date("2026-12-01T10:00:00+05:30");
    expect(canFarmerChange("BOOKED", start, new Date("2026-12-01T07:59:00+05:30"))).toBe(true);
    expect(canFarmerChange("BOOKED", start, new Date("2026-12-01T08:00:00+05:30"))).toBe(true);
    expect(canFarmerChange("BOOKED", start, new Date("2026-12-01T08:01:00+05:30"))).toBe(false);
    expect(canFarmerChange("SAMPLE_COLLECTED", start, new Date("2026-11-20T10:00:00+05:30"))).toBe(false);
  });
});

describe("phone and IST helpers", () => {
  it("normalises Indian mobile numbers", () => {
    expect(normalizePhone("+91 98765-43210")).toBe("9876543210");
    expect(normalizePhone("098765 43210")).toBe("9876543210");
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("5876543210")).toBeNull();
    expect(maskPhone("9876543210")).toBe("98•••••210");
  });

  it("works in IST regardless of server timezone", () => {
    expect(istDate(new Date("2026-11-16T19:00:00Z"))).toBe("2026-11-17");
    expect(istInstant("2026-11-17", "10:00").toISOString()).toBe("2026-11-17T04:30:00.000Z");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(weekStart("2026-11-22")).toBe("2026-11-16");
  });
});
