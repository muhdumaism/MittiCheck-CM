/**
 * SOIL CARE synthetic demonstration data (Datasets D + F) → MittiCheck.
 *   npx tsx prisma/seed-soilcare-demo.ts            add (skipped if already present)
 *   npx tsx prisma/seed-soilcare-demo.ts --remove   remove everything this script added
 * Also runs on container start with SEED_SOILCARE_DEMO=1.
 *
 * Every record is synthetic and labelled so: farmer names start with "Demo farmer", phones start with 0
 * (the app rejects these at login, so nobody can sign in as them), booking codes start with "SYN-",
 * verify codes with "SYN", and booking notes say "SYNTHETIC DEMONSTRATION DATA". Labs are the real
 * directory labs the demo appointments reference (Dataset A); they are added inactive so they don't
 * appear in the booking wizard, and are only removed again if this script created them.
 * Existing data is never changed or deleted by the add step.
 */
import { PrismaClient, type BookingStatus, type Irrigation } from "@prisma/client";
import demo from "../src/data/soilcare/demo.json";
import labsDir from "../src/data/soilcare/labs.json";
import { rateAll, type SoilValues } from "../src/lib/soil/ratings";
import { buildRecommendations } from "../src/lib/soil/recommendations";
import { istInstant } from "../src/lib/time";
import { TEST_TYPES } from "./catalog";

const prisma = new PrismaClient();
const NOTE = "SYNTHETIC DEMONSTRATION DATA";
const DEMO_STAFF_PHONE = "0099999999";
const DAY = 86_400_000;

const CROP: Record<string, string> = {
  Rice: "paddy", Wheat: "wheat", Cotton: "cotton", Coconut: "coconut", Potato: "potato", Tomato: "tomato", Groundnut: "groundnut",
  Ragi: "ragi", Sugarcane: "sugarcane", Coffee: "coffee", Cardamom: "cardamom", Maize: "maize", Onion: "onion",
  "Black Pepper": "blackpepper", Banana: "banana", Tea: "tea", Chickpea: "chickpea", "Green Gram": "greengram",
};
const cropKey = (name: string | null) => (name && CROP[name]) || "paddy";

function irrigation(source: string | null): Irrigation {
  const s = (source ?? "").toLowerCase();
  const first = s.split(/[/+]/)[0];
  for (const text of [first, s]) {
    if (text.includes("drip")) return "DRIP";
    if (text.includes("sprinkler")) return "SPRINKLER";
    if (text.includes("canal")) return "CANAL";
    if (text.includes("tubewell") || text.includes("borewell")) return "BOREWELL";
    if (text.includes("well")) return "OPEN_WELL";
    if (text.includes("rainfed")) return "RAINFED";
  }
  return "RAINFED";
}

/** Workflow stage in Dataset F → MittiCheck booking status. */
function statusFor(stage: string): BookingStatus {
  if (stage === "Appointment Rejected") return "CANCELLED";
  if (stage === "Report Published") return "REPORT_READY";
  if (stage === "Sample Received at Lab") return "SAMPLE_COLLECTED";
  if (["Testing in Progress", "Testing Completed", "Report Generated"].includes(stage)) return "IN_TESTING";
  return "BOOKED"; // Appointment Pending, Collection Scheduled, Farmer Self-Submission Scheduled
}

async function uniqueCode(base: string, taken: Set<string>) {
  const letters = base.toUpperCase().replace(/[^A-Z]/g, "");
  const stem = (letters.slice(0, 3) || "LAB").padEnd(3, "X");
  const options = [stem, ...[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((a) => stem + a)];
  for (const a of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") for (const b of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") options.push(stem + a + b);
  const code = options.find((c) => !taken.has(c))!;
  taken.add(code);
  return code;
}

async function remove() {
  const bookings = await prisma.booking.findMany({ where: { code: { startsWith: "SYN-" } }, select: { id: true, slotId: true } });
  const ids = bookings.map((b) => b.id);
  const farmers = await prisma.user.findMany({ where: { name: { startsWith: "Demo farmer FRM-SYN-" }, phone: { startsWith: "0" } }, select: { id: true } });
  const farmerIds = farmers.map((f) => f.id);
  await prisma.$transaction([
    prisma.report.deleteMany({ where: { bookingId: { in: ids } } }),
    prisma.sample.deleteMany({ where: { bookingId: { in: ids } } }),
    prisma.statusEvent.deleteMany({ where: { bookingId: { in: ids } } }),
    prisma.booking.deleteMany({ where: { id: { in: ids } } }),
    prisma.notification.deleteMany({ where: { userId: { in: farmerIds } } }),
    prisma.farm.deleteMany({ where: { farmerId: { in: farmerIds } } }),
    prisma.user.deleteMany({ where: { id: { in: farmerIds } } }),
  ]);
  // Slots and labs the demo created: only empty slots of inactive directory labs with no bookings left.
  const demoLabIds = [...new Set(demo.appointments.map((a) => a.labId))];
  const labs = await prisma.lab.findMany({ where: { directoryId: { in: demoLabIds }, isActive: false }, include: { _count: { select: { staff: true } } } });
  let labsRemoved = 0;
  for (const lab of labs) {
    const left = await prisma.booking.count({ where: { slot: { labId: lab.id } } });
    if (left > 0 || lab._count.staff > 0) continue;
    await prisma.slot.deleteMany({ where: { labId: lab.id } });
    await prisma.lab.delete({ where: { id: lab.id } });
    labsRemoved++;
  }
  const staff = await prisma.user.findUnique({ where: { phone: DEMO_STAFF_PHONE } });
  if (staff && (await prisma.sample.count({ where: { collectedById: staff.id } })) === 0) await prisma.user.delete({ where: { id: staff.id } }).catch(() => undefined);
  console.log(`SOIL CARE demo removed: ${ids.length} bookings, ${farmerIds.length} farmers, ${labsRemoved} labs.`);
}

async function add() {
  if (await prisma.booking.findFirst({ where: { code: { startsWith: "SYN-" } } })) {
    console.log("SOIL CARE demo data already present; nothing added.");
    return;
  }

  // Test type: the full Soil Health Card test from the catalogue (added if missing).
  const shc = TEST_TYPES[1];
  const testType = (await prisma.testType.findFirst({ where: { name: shc.name } })) ?? (await prisma.testType.create({ data: shc }));

  const staff =
    (await prisma.user.findUnique({ where: { phone: DEMO_STAFF_PHONE } })) ??
    (await prisma.user.create({ data: { name: "Demo lab staff (synthetic)", phone: DEMO_STAFF_PHONE, role: "STAFF", isActive: false } }));

  // Labs referenced by the appointments (real directory labs).
  const taken = new Set((await prisma.lab.findMany({ select: { code: true } })).map((l) => l.code));
  const labByDir = new Map<string, { id: string; code: string }>();
  let labsAdded = 0;
  for (const dirId of [...new Set(demo.appointments.map((a) => a.labId))]) {
    const existing = await prisma.lab.findFirst({ where: { directoryId: dirId } });
    if (existing) {
      labByDir.set(dirId, existing);
      continue;
    }
    const d = labsDir.find((l) => l.id === dirId);
    if (!d) throw new Error(`Directory lab ${dirId} not found`);
    const lab = await prisma.lab.create({
      data: {
        name: d.name.slice(0, 120),
        code: await uniqueCode(d.district ?? d.state, taken),
        directoryId: d.id,
        address: (d.address ?? [d.city, d.district, d.state].filter(Boolean).join(", ")).slice(0, 200),
        district: d.district ?? d.state,
        state: d.state,
        phone: (d.phone ?? "").split(",")[0].trim(),
        openTime: "09:00",
        closeTime: "17:30",
        isActive: false,
      },
    });
    labByDir.set(dirId, lab);
    labsAdded++;
  }

  // Farmers and their farm plots.
  const farmerById = new Map<string, string>();
  for (const f of demo.farmers) {
    const n = Number(f.id.replace(/\D/g, ""));
    const user = await prisma.user.create({
      data: { name: `Demo farmer ${f.id}`, phone: `0${String(n).padStart(9, "0")}`, role: "FARMER", language: "en", village: f.village, district: f.district, state: f.state },
    });
    farmerById.set(f.id, user.id);
  }
  const farmById = new Map<string, string>();
  for (const l of demo.farmlands) {
    const farmerId = farmerById.get(l.farmerId);
    if (!farmerId) continue;
    const farm = await prisma.farm.create({
      data: {
        farmerId,
        label: `${l.id}${l.soilType ? ` · ${l.soilType}` : ""}`.slice(0, 80),
        village: (l.location ?? "").split(",")[0] || "—",
        areaAcres: Math.round((l.areaHa ?? 0) * 2.471 * 100) / 100,
        irrigation: irrigation(l.irrigation),
        lastCrop: l.previousCrop,
      },
    });
    farmById.set(l.id, farm.id);
  }

  // Appointments → bookings (+ samples, status history, reports).
  const reportByAppt = new Map(demo.reports.map((r) => [r.appointmentId, r]));
  const farmland = new Map(demo.farmlands.map((l) => [l.id, l]));
  let n = 0;
  let published = 0;
  for (const a of demo.appointments) {
    n++;
    const lab = labByDir.get(a.labId)!;
    const [start, end] = a.slot.split("-");
    const slot =
      (await prisma.slot.findFirst({ where: { labId: lab.id, date: a.date, startTime: start } })) ??
      (await prisma.slot.create({ data: { labId: lab.id, date: a.date, startTime: start, endTime: end, startsAt: istInstant(a.date, start), capacity: 8 } }));
    const status = statusFor(a.stage);
    const report = reportByAppt.get(a.id);
    const crop = cropKey(report?.crop ?? farmland.get(a.farmlandId)?.crop ?? null);
    const slotStart = istInstant(a.date, start);
    const createdAt = new Date(slotStart.getTime() - 3 * DAY);
    const sampleAt = new Date(slotStart.getTime() + 40 * 60_000);
    const testingAt = new Date(sampleAt.getTime() + DAY);
    const events: { status: BookingStatus; changedById: string; createdAt: Date; note?: string }[] = [{ status: "BOOKED", changedById: farmerById.get(a.farmerId)!, createdAt }];
    if (status === "CANCELLED") events.push({ status: "CANCELLED", changedById: staff.id, createdAt: new Date(createdAt.getTime() + DAY), note: "Rejected: out of service area" });
    if (["SAMPLE_COLLECTED", "IN_TESTING", "REPORT_READY"].includes(status)) events.push({ status: "SAMPLE_COLLECTED", changedById: staff.id, createdAt: sampleAt });
    if (["IN_TESTING", "REPORT_READY"].includes(status)) events.push({ status: "IN_TESTING", changedById: staff.id, createdAt: testingAt });
    const publishedAt = report?.published ? istInstant(report.published, "16:00") : null;
    if (status === "REPORT_READY") events.push({ status: "REPORT_READY", changedById: staff.id, createdAt: publishedAt ?? testingAt });

    const booking = await prisma.booking.create({
      data: {
        code: `SYN-26-${String(n).padStart(4, "0")}`,
        farmerId: farmerById.get(a.farmerId)!,
        farmId: farmById.get(a.farmlandId)!,
        slotId: slot.id,
        testTypeId: testType.id,
        plannedCrop: crop,
        status,
        paymentStatus: status === "REPORT_READY" ? "PAID" : "PENDING",
        notes: `${NOTE} · SOIL CARE ${a.id} · ${a.method}`,
        createdById: farmerById.get(a.farmerId)!,
        createdAt,
        events: { create: events },
      },
    });
    if (status !== "CANCELLED") await prisma.slot.update({ where: { id: slot.id }, data: { bookedCount: { increment: 1 } } });
    if (["SAMPLE_COLLECTED", "IN_TESTING", "REPORT_READY"].includes(status)) {
      await prisma.sample.create({ data: { bookingId: booking.id, sampleCode: a.sampleId ?? `SMP-${booking.code}`, collectedAt: sampleAt, collectedById: staff.id, depthCm: 15, condition: "NORMAL" } });
    }
    if (report) {
      const values: SoilValues = {};
      for (const [k, v] of Object.entries(report.values)) if (typeof v === "number") values[k as keyof SoilValues] = v;
      const ratings = rateAll(values);
      const isPublished = status === "REPORT_READY" && publishedAt;
      if (isPublished) published++;
      await prisma.report.create({
        data: {
          bookingId: booking.id,
          values,
          ratings,
          recommendations: buildRecommendations(ratings, crop) as never,
          remarks: [NOTE, report.rating, report.amendments, report.advisory].filter(Boolean).join(" · ").slice(0, 500),
          verifyCode: isPublished ? `SYN${String(published).padStart(5, "0")}` : null,
          publishedAt: isPublished ? publishedAt : null,
          verifiedById: isPublished ? staff.id : null,
          version: 1,
          isCurrent: Boolean(isPublished),
          createdAt: istInstant(report.generated, "11:00"),
        },
      });
    }
  }
  console.log(`SOIL CARE demo added: ${labsAdded} labs (inactive), ${farmerById.size} farmers, ${farmById.size} plots, ${n} bookings, ${published} published reports.`);
}

(process.argv.includes("--remove") ? remove() : add())
  .catch((err) => {
    console.error("SOIL CARE demo import failed:", err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
