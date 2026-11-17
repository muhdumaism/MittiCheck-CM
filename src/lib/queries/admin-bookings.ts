import type { BookingStatus, PaymentStatus, Prisma } from "@prisma/client";
import { isValidDate } from "@/lib/time";

export const BOOKING_STATUSES: BookingStatus[] = ["BOOKED", "SAMPLE_COLLECTED", "IN_TESTING", "REPORT_READY", "CANCELLED", "NO_SHOW"];
export const PAYMENT_STATUSES: PaymentStatus[] = ["PENDING", "PAID", "WAIVED"];
export const SORTS = ["date", "code", "status", "farmer", "created"] as const;
export type SortKey = (typeof SORTS)[number];
export const PAGE_SIZES = [20, 50, 100] as const;

export interface BookingFilters {
  q: string;
  status: BookingStatus | "";
  labId: string;
  from: string;
  to: string;
  testTypeId: string;
  payment: PaymentStatus | "";
  sort: SortKey;
  dir: "asc" | "desc";
  page: number;
  size: number;
}

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseBookingFilters(sp: SP): BookingFilters {
  const status = one(sp.status) as BookingStatus;
  const payment = one(sp.payment) as PaymentStatus;
  const sort = one(sp.sort) as SortKey;
  const size = Number(one(sp.size));
  return {
    q: one(sp.q).trim().slice(0, 60),
    status: BOOKING_STATUSES.includes(status) ? status : "",
    labId: one(sp.lab),
    from: isValidDate(one(sp.from)) ? one(sp.from) : "",
    to: isValidDate(one(sp.to)) ? one(sp.to) : "",
    testTypeId: one(sp.test),
    payment: PAYMENT_STATUSES.includes(payment) ? payment : "",
    sort: SORTS.includes(sort) ? sort : "date",
    dir: one(sp.dir) === "asc" ? "asc" : "desc",
    page: Math.max(1, Number(one(sp.page)) || 1),
    size: (PAGE_SIZES as readonly number[]).includes(size) ? size : 20,
  };
}

/** Builds the Prisma filter. `scopeLabId` (staff's lab, or the admin's chosen lab) always wins over the lab filter. */
export function buildBookingWhere(f: BookingFilters, scopeLabId: string | null): Prisma.BookingWhereInput {
  const labId = scopeLabId ?? (f.labId || undefined);
  const digits = f.q.replace(/\D/g, "");
  const slot: Prisma.SlotWhereInput = {
    ...(labId ? { labId } : {}),
    ...(f.from || f.to ? { date: { ...(f.from ? { gte: f.from } : {}), ...(f.to ? { lte: f.to } : {}) } } : {}),
  };
  return {
    ...(Object.keys(slot).length ? { slot } : {}),
    ...(f.status ? { status: f.status } : {}),
    ...(f.testTypeId ? { testTypeId: f.testTypeId } : {}),
    ...(f.payment ? { paymentStatus: f.payment } : {}),
    ...(f.q
      ? {
          OR: [
            { code: { contains: f.q.toUpperCase() } },
            { farmer: { name: { contains: f.q } } },
            ...(digits.length >= 3 ? [{ farmer: { phone: { contains: digits } } }] : []),
            { farm: { village: { contains: f.q } } },
          ],
        }
      : {}),
  };
}

export function buildBookingOrder(f: BookingFilters): Prisma.BookingOrderByWithRelationInput[] {
  switch (f.sort) {
    case "code":
      return [{ code: f.dir }];
    case "status":
      return [{ status: f.dir }, { code: "desc" }];
    case "farmer":
      return [{ farmer: { name: f.dir } }];
    case "created":
      return [{ createdAt: f.dir }];
    default:
      return [{ slot: { startsAt: f.dir } }, { code: "desc" }];
  }
}

export function filtersToQuery(f: Partial<BookingFilters>): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.status) p.set("status", f.status);
  if (f.labId) p.set("lab", f.labId);
  if (f.from) p.set("from", f.from);
  if (f.to) p.set("to", f.to);
  if (f.testTypeId) p.set("test", f.testTypeId);
  if (f.payment) p.set("payment", f.payment);
  if (f.sort && f.sort !== "date") p.set("sort", f.sort);
  if (f.dir && f.dir !== "desc") p.set("dir", f.dir);
  if (f.size && f.size !== 20) p.set("size", String(f.size));
  if (f.page && f.page > 1) p.set("page", String(f.page));
  return p.toString();
}

export const bookingRowInclude = {
  farmer: { select: { id: true, name: true, phone: true, village: true } },
  farm: { select: { label: true, village: true } },
  testType: { select: { name: true, nameHi: true } },
  slot: { select: { date: true, startTime: true, endTime: true, startsAt: true, labId: true, lab: { select: { name: true, code: true } } } },
} satisfies Prisma.BookingInclude;
