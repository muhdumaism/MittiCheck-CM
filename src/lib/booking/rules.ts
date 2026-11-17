import type { BookingStatus } from "@prisma/client";

export const FLOW: BookingStatus[] = ["BOOKED", "SAMPLE_COLLECTED", "IN_TESTING", "REPORT_READY"];
export const ACTIVE_STATUSES: BookingStatus[] = ["BOOKED", "SAMPLE_COLLECTED", "IN_TESTING"];
export const MAX_ACTIVE_BOOKINGS = 3;
export const CANCEL_CUTOFF_MS = 2 * 60 * 60 * 1000;

/** Status may only move one step forward, or BOOKED → CANCELLED / NO_SHOW. */
export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  if (to === "CANCELLED" || to === "NO_SHOW") return from === "BOOKED";
  const i = FLOW.indexOf(from);
  return i >= 0 && FLOW[i + 1] === to;
}

export function nextStatus(from: BookingStatus): BookingStatus | null {
  const i = FLOW.indexOf(from);
  return i >= 0 && i < FLOW.length - 1 ? FLOW[i + 1] : null;
}

/** Farmers may cancel/reschedule a BOOKED booking until 2 hours before the slot. */
export function canFarmerChange(status: BookingStatus, slotStartsAt: Date, now: Date = new Date()): boolean {
  return status === "BOOKED" && slotStartsAt.getTime() - now.getTime() >= CANCEL_CUTOFF_MS;
}

export class BookingError extends Error {
  constructor(
    public code:
      | "SLOT_FULL"
      | "SLOT_BLOCKED"
      | "SLOT_PAST"
      | "SLOT_NOT_FOUND"
      | "TOO_MANY_ACTIVE"
      | "NOT_ALLOWED"
      | "CUTOFF_PASSED"
      | "INVALID_TRANSITION"
      | "NOT_FOUND"
      | "FARM_NOT_FOUND"
      | "TEST_NOT_FOUND",
  ) {
    super(code);
    this.name = "BookingError";
  }
}
