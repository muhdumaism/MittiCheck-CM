import { PrismaClient, type BookingStatus, type Irrigation, type PaymentStatus } from "@prisma/client";
import { rateAll, type SoilValues } from "../src/lib/soil/ratings";
import { buildRecommendations } from "../src/lib/soil/recommendations";
import { addDays, istDate, istInstant, weekday } from "../src/lib/time";

const prisma = new PrismaClient();

// Deterministic PRNG so every `db:reset` produces the same demo data.
let seed = 20261116;
function rand() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
const between = (a: number, b: number, dp = 2) => Number((a + rand() * (b - a)).toFixed(dp));
const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];

const TODAY = istDate();

const LABS = [
  { code: "NSK", name: "Nashik District Soil Testing Laboratory", address: "Krishi Bhavan, Trimbak Road, Nashik 422002", district: "Nashik", state: "Maharashtra", phone: "02532578410", openTime: "09:30", closeTime: "17:30" },
  { code: "LDH", name: "Ludhiana Soil & Water Testing Lab", address: "Near PAU Gate No. 1, Ferozepur Road, Ludhiana 141004", district: "Ludhiana", state: "Punjab", phone: "01612401960", openTime: "09:00", closeTime: "17:00" },
  { code: "VDS", name: "Vidisha Mitti Parikshan Kendra", address: "Krishi Upaj Mandi Campus, Sanchi Road, Vidisha 464001", district: "Vidisha", state: "Madhya Pradesh", phone: "07592232215", openTime: "10:00", closeTime: "17:00" },
];

const TEST_TYPES = [
  { name: "Basic NPK test", nameHi: "मूल NPK जाँच", description: "pH, EC, organic carbon and the three main nutrients (N, P, K). Good for a quick fertiliser plan.", descriptionHi: "pH, EC, जैविक कार्बन और तीन मुख्य पोषक तत्व (N, P, K)। जल्दी खाद योजना बनाने के लिए अच्छा।", price: 150, turnaroundDays: 5, parameters: ["ph", "ec", "oc", "n", "p", "k"], sortOrder: 1 },
  { name: "Soil Health Card – full (12 parameters)", nameHi: "मृदा स्वास्थ्य कार्ड – पूर्ण (12 मानक)", description: "All 12 Soil Health Card parameters: pH, EC, OC, N, P, K, S, Zn, Fe, Mn, Cu and B.", descriptionHi: "मृदा स्वास्थ्य कार्ड के सभी 12 मानक: pH, EC, OC, N, P, K, S, Zn, Fe, Mn, Cu और B।", price: 300, turnaroundDays: 7, parameters: ["ph", "ec", "oc", "n", "p", "k", "s", "zn", "fe", "mn", "cu", "b"], sortOrder: 2 },
  { name: "Micronutrient panel", nameHi: "सूक्ष्म पोषक तत्व जाँच", description: "Sulphur and micronutrients (Zn, Fe, Mn, Cu, B) with pH and EC. Useful when leaves turn pale or growth is patchy.", descriptionHi: "सल्फर और सूक्ष्म पोषक तत्व (Zn, Fe, Mn, Cu, B), साथ में pH और EC। पत्ते पीले पड़ें या बढ़वार असमान हो तो उपयोगी।", price: 250, turnaroundDays: 6, parameters: ["ph", "ec", "s", "zn", "fe", "mn", "cu", "b"], sortOrder: 3 },
  { name: "Express full test", nameHi: "एक्सप्रेस पूर्ण जाँच", description: "All 12 parameters with priority processing, for when sowing is close.", descriptionHi: "सभी 12 मानक, प्राथमिकता से जाँच – जब बुवाई नज़दीक हो।", price: 450, turnaroundDays: 3, parameters: ["ph", "ec", "oc", "n", "p", "k", "s", "zn", "fe", "mn", "cu", "b"], sortOrder: 4 },
];

type FarmerSeed = { name: string; phone: string; village: string; lab: "NSK" | "LDH" | "VDS"; language: "en" | "hi"; farms: { label: string; survey: string; acres: number; irrigation: Irrigation; lastCrop: string }[] };

const FARMERS: FarmerSeed[] = [
  { name: "Ramesh Patil", phone: "9800000001", village: "Pimpalgaon Baswant", lab: "NSK", language: "en", farms: [
    { label: "Home field", survey: "112/3", acres: 3.5, irrigation: "DRIP", lastCrop: "Grapes" },
    { label: "River-side plot", survey: "87/1A", acres: 2, irrigation: "OPEN_WELL", lastCrop: "Onion" },
  ] },
  { name: "Sunita Jadhav", phone: "9800000002", village: "Niphad", lab: "NSK", language: "hi", farms: [{ label: "Main farm", survey: "45/2", acres: 4, irrigation: "CANAL", lastCrop: "Sugarcane" }] },
  { name: "Vithal Shinde", phone: "9800000003", village: "Sinnar", lab: "NSK", language: "en", farms: [{ label: "Upper field", survey: "201", acres: 5.5, irrigation: "RAINFED", lastCrop: "Soybean" }] },
  { name: "Kavita Pawar", phone: "9800000004", village: "Dindori", lab: "NSK", language: "hi", farms: [{ label: "Tomato plot", survey: "19/4", acres: 1.5, irrigation: "DRIP", lastCrop: "Tomato" }] },
  { name: "Dattatray Kale", phone: "9800000005", village: "Yeola", lab: "NSK", language: "en", farms: [{ label: "Well field", survey: "330/2", acres: 6, irrigation: "BOREWELL", lastCrop: "Cotton" }] },
  { name: "Baldev Singh", phone: "9800000006", village: "Jagraon", lab: "LDH", language: "hi", farms: [{ label: "Tubewell khet", survey: "Khasra 512", acres: 8, irrigation: "BOREWELL", lastCrop: "Paddy" }] },
  { name: "Harpreet Kaur", phone: "9800000007", village: "Khanna", lab: "LDH", language: "en", farms: [{ label: "North field", survey: "Khasra 77", acres: 5, irrigation: "CANAL", lastCrop: "Wheat" }] },
  { name: "Jaswinder Singh Gill", phone: "9800000008", village: "Raikot", lab: "LDH", language: "hi", farms: [{ label: "Pind wala khet", survey: "Khasra 1290", acres: 10, irrigation: "BOREWELL", lastCrop: "Paddy" }] },
  { name: "Manjit Kaur", phone: "9800000009", village: "Samrala", lab: "LDH", language: "en", farms: [{ label: "Maize plot", survey: "Khasra 34", acres: 3, irrigation: "SPRINKLER", lastCrop: "Maize" }] },
  { name: "Gurmeet Singh Dhillon", phone: "9800000010", village: "Sudhar", lab: "LDH", language: "hi", farms: [{ label: "Canal side", survey: "Khasra 605", acres: 7, irrigation: "CANAL", lastCrop: "Wheat" }] },
  { name: "Ramesh Kushwaha", phone: "9800000011", village: "Ganj Basoda", lab: "VDS", language: "hi", farms: [{ label: "Kala khet", survey: "Khasra 88/2", acres: 6, irrigation: "RAINFED", lastCrop: "Soybean" }] },
  { name: "Seema Ahirwar", phone: "9800000012", village: "Sironj", lab: "VDS", language: "hi", farms: [{ label: "Ghar ke paas", survey: "Khasra 14", acres: 2.5, irrigation: "OPEN_WELL", lastCrop: "Wheat" }] },
  { name: "Mohan Lal Patel", phone: "9800000013", village: "Lateri", lab: "VDS", language: "hi", farms: [{ label: "Bada khet", survey: "Khasra 211", acres: 9, irrigation: "BOREWELL", lastCrop: "Wheat" }] },
  { name: "Sushila Bai Meena", phone: "9800000014", village: "Kurwai", lab: "VDS", language: "hi", farms: [{ label: "Talab wala khet", survey: "Khasra 59", acres: 4, irrigation: "CANAL", lastCrop: "Groundnut" }] },
  { name: "Lakhan Singh Yadav", phone: "9800000015", village: "Gyaraspur", lab: "VDS", language: "en", farms: [{ label: "Road side field", survey: "Khasra 402", acres: 5, irrigation: "RAINFED", lastCrop: "Soybean" }] },
];

/** District-typical value ranges (black cotton soils in Nashik/Vidisha, alluvial in Ludhiana). */
function soilValues(lab: string, params: string[], tweak = 0): SoilValues {
  const p = {
    NSK: { ph: [7.4, 8.6], ec: [0.2, 1.4], oc: [0.3, 0.8], n: [170, 330], p: [8, 28], k: [180, 420], s: [6, 18], zn: [0.35, 0.9], fe: [3, 9], mn: [2.2, 9], cu: [0.4, 2.2], b: [0.3, 0.9] },
    LDH: { ph: [7.2, 8.4], ec: [0.15, 0.9], oc: [0.25, 0.6], n: [160, 300], p: [12, 40], k: [100, 260], s: [8, 22], zn: [0.3, 1.1], fe: [3.5, 12], mn: [1.5, 7], cu: [0.2, 1.4], b: [0.25, 0.8] },
    VDS: { ph: [7.0, 8.1], ec: [0.1, 0.7], oc: [0.35, 0.85], n: [150, 320], p: [7, 22], k: [220, 480], s: [7, 20], zn: [0.4, 1.0], fe: [4, 14], mn: [3, 12], cu: [0.5, 2.5], b: [0.35, 1.0] },
  }[lab]!;
  const v: SoilValues = {};
  for (const key of params) {
    const [a, b] = p[key as keyof typeof p];
    const dp = key === "n" || key === "k" ? 0 : key === "ph" || key === "p" || key === "s" ? 1 : 2;
    v[key as keyof SoilValues] = between(a + (b - a) * tweak, b + (b - a) * tweak, dp);
  }
  return v;
}

function hm(h: number, m = 0) {
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

async function main() {
  // The seed wipes all rows. Only run it on a local SQLite file unless explicitly allowed.
  const url = process.env.DATABASE_URL ?? "";
  if (!url.startsWith("file:") && process.env.SEED_ALLOW_REMOTE !== "1") {
    throw new Error("Refusing to seed: DATABASE_URL is not a local SQLite file. Set SEED_ALLOW_REMOTE=1 to seed a hosted demo database (this deletes all its data).");
  }
  console.log(`Seeding MittiCheck demo data (today = ${TODAY}, IST)…`);
  await prisma.$transaction([
    prisma.notification.deleteMany(),
    prisma.statusEvent.deleteMany(),
    prisma.report.deleteMany(),
    prisma.sample.deleteMany(),
    prisma.booking.deleteMany(),
    prisma.slot.deleteMany(),
    prisma.farm.deleteMany(),
    prisma.staffLab.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.savedView.deleteMany(),
    prisma.setting.deleteMany(),
    prisma.otpCode.deleteMany(),
    prisma.user.deleteMany(),
    prisma.lab.deleteMany(),
    prisma.testType.deleteMany(),
  ]);

  const labs = Object.fromEntries(await Promise.all(LABS.map(async (l) => [l.code, await prisma.lab.create({ data: l })] as const)));
  const tests = await Promise.all(TEST_TYPES.map((t) => prisma.testType.create({ data: t })));

  const admin = await prisma.user.create({ data: { name: "Anjali Rao", phone: "9000000001", role: "ADMIN", language: "en", district: "Pune", state: "Maharashtra" } });
  const staffNsk = await prisma.user.create({ data: { name: "Priya Deshmukh", phone: "9000000002", role: "STAFF", language: "en", district: "Nashik", state: "Maharashtra", staffLabs: { create: { labId: labs.NSK.id } } } });
  const staffLdh = await prisma.user.create({ data: { name: "Gurpreet Singh Sandhu", phone: "9000000003", role: "STAFF", language: "hi", district: "Ludhiana", state: "Punjab", staffLabs: { create: { labId: labs.LDH.id } } } });
  const staffByLab: Record<string, string> = { NSK: staffNsk.id, LDH: staffLdh.id, VDS: admin.id };

  const farmers = await Promise.all(
    FARMERS.map((f) =>
      prisma.user.create({
        data: {
          name: f.name,
          phone: f.phone,
          role: "FARMER",
          language: f.language,
          village: f.village,
          district: LABS.find((l) => l.code === f.lab)!.district,
          state: LABS.find((l) => l.code === f.lab)!.state,
          createdAt: istInstant(addDays(TODAY, -120 + Math.floor(rand() * 40)), "11:00"),
          farms: { create: f.farms.map((fm) => ({ label: fm.label, surveyNumber: fm.survey, village: f.village, areaAcres: fm.acres, irrigation: fm.irrigation, lastCrop: fm.lastCrop })) },
        },
        include: { farms: true },
      }),
    ),
  );

  // ---- Slots: Mon–Sat, two sessions a day, for the next 21 days. One holiday per lab is blocked.
  const slotKey = (lab: string, date: string, start: string) => `${lab}|${date}|${start}`;
  const slotMap = new Map<string, string>();
  const ensureSlot = async (labCode: string, date: string, start: string, end: string, capacity = 8, isBlocked = false) => {
    const k = slotKey(labCode, date, start);
    const existing = slotMap.get(k);
    if (existing) return existing;
    const s = await prisma.slot.create({ data: { labId: labs[labCode].id, date, startTime: start, endTime: end, startsAt: istInstant(date, start), capacity, isBlocked } });
    slotMap.set(k, s.id);
    return s.id;
  };
  const holidays: Record<string, number> = { NSK: 9, LDH: 12, VDS: 15 };
  for (const code of Object.keys(labs)) {
    const rows = [];
    for (let d = 0; d <= 21; d++) {
      const date = addDays(TODAY, d);
      if (weekday(date) === 0) continue;
      const blocked = d === holidays[code];
      for (const [start, end] of [[hm(10), hm(13)], [hm(14), hm(17)]]) {
        rows.push({ labId: labs[code].id, date, startTime: start, endTime: end, startsAt: istInstant(date, start), capacity: 8, isBlocked: blocked });
      }
    }
    await prisma.slot.createMany({ data: rows });
    const created = await prisma.slot.findMany({ where: { labId: labs[code].id } });
    for (const s of created) slotMap.set(slotKey(code, s.date, s.startTime), s.id);
  }

  // ---- Bookings. Each plan item: farmer index, farm index, test index, day offset, session, status, crop.
  type Plan = { f: number; farm?: number; t: number; day: number; pm?: boolean; status: BookingStatus; crop: string; pay?: PaymentStatus; tweak?: number; notes?: string };
  const plans: Plan[] = [
    // Ramesh Patil: three reports for the same farm over two years (trend chart), plus an upcoming booking.
    { f: 0, farm: 0, t: 1, day: -730, status: "REPORT_READY", crop: "tomato", pay: "PAID", tweak: -0.15 },
    { f: 0, farm: 0, t: 1, day: -366, status: "REPORT_READY", crop: "onion", pay: "PAID", tweak: -0.05 },
    { f: 0, farm: 0, t: 1, day: -24, status: "REPORT_READY", crop: "onion", pay: "PAID", tweak: 0.1 },
    { f: 0, farm: 1, t: 0, day: 1, status: "BOOKED", crop: "onion", notes: "Field is 2 km from the main road." },
    // Published reports for others (7 more → 10 total).
    { f: 1, t: 1, day: -40, status: "REPORT_READY", crop: "sugarcane", pay: "PAID" },
    { f: 5, t: 1, day: -33, pm: true, status: "REPORT_READY", crop: "paddy", pay: "PAID" },
    { f: 6, t: 0, day: -28, status: "REPORT_READY", crop: "wheat", pay: "PAID" },
    { f: 10, t: 1, day: -21, status: "REPORT_READY", crop: "soybean", pay: "WAIVED" },
    { f: 12, t: 3, day: -15, pm: true, status: "REPORT_READY", crop: "wheat", pay: "PAID" },
    { f: 13, t: 2, day: -12, status: "REPORT_READY", crop: "groundnut", pay: "PAID" },
    { f: 7, t: 1, day: -9, status: "REPORT_READY", crop: "paddy", pay: "PAID" },
    // In testing (results being entered).
    { f: 2, t: 1, day: -8, status: "IN_TESTING", crop: "soybean", pay: "PAID" },
    { f: 8, t: 0, day: -7, pm: true, status: "IN_TESTING", crop: "maize", pay: "PAID" },
    { f: 11, t: 2, day: -6, status: "IN_TESTING", crop: "wheat", pay: "WAIVED" },
    { f: 4, t: 3, day: -5, status: "IN_TESTING", crop: "cotton", pay: "PAID" },
    { f: 9, t: 1, day: -4, pm: true, status: "IN_TESTING", crop: "wheat", pay: "PAID" },
    // Sample collected, waiting for testing.
    { f: 3, t: 0, day: -3, status: "SAMPLE_COLLECTED", crop: "tomato", pay: "PAID" },
    { f: 14, t: 1, day: -3, pm: true, status: "SAMPLE_COLLECTED", crop: "soybean", pay: "PENDING" },
    { f: 6, t: 2, day: -2, status: "SAMPLE_COLLECTED", crop: "wheat", pay: "PAID" },
    { f: 13, t: 0, day: -2, pm: true, status: "SAMPLE_COLLECTED", crop: "groundnut", pay: "PENDING" },
    { f: 1, t: 2, day: -1, status: "SAMPLE_COLLECTED", crop: "sugarcane", pay: "PAID" },
    // No-shows and cancellations.
    { f: 4, t: 0, day: -11, status: "NO_SHOW", crop: "cotton" },
    { f: 9, t: 0, day: -10, status: "NO_SHOW", crop: "wheat" },
    { f: 12, t: 0, day: -6, pm: true, status: "NO_SHOW", crop: "wheat" },
    { f: 2, t: 0, day: -14, status: "CANCELLED", crop: "soybean" },
    { f: 7, t: 3, day: 3, status: "CANCELLED", crop: "paddy" },
    { f: 11, t: 0, day: 4, pm: true, status: "CANCELLED", crop: "wheat" },
    { f: 0, farm: 1, t: 2, day: -45, status: "CANCELLED", crop: "onion" },
    // Upcoming (today and later).
    { f: 3, t: 1, day: 0, pm: true, status: "BOOKED", crop: "tomato" },
    { f: 4, t: 1, day: 0, pm: true, status: "BOOKED", crop: "cotton", pay: "PAID" },
    { f: 8, t: 1, day: 0, pm: true, status: "BOOKED", crop: "maize" },
    { f: 10, t: 2, day: 0, pm: true, status: "BOOKED", crop: "soybean" },
    { f: 5, t: 0, day: 1, status: "BOOKED", crop: "wheat" },
    { f: 14, t: 0, day: 2, status: "BOOKED", crop: "soybean" },
    { f: 12, t: 1, day: 2, pm: true, status: "BOOKED", crop: "wheat" },
    { f: 9, t: 3, day: 3, status: "BOOKED", crop: "wheat", pay: "PAID" },
    { f: 7, t: 0, day: 5, status: "BOOKED", crop: "paddy" },
    { f: 2, t: 2, day: 6, pm: true, status: "BOOKED", crop: "soybean" },
    { f: 11, t: 1, day: 7, status: "BOOKED", crop: "wheat" },
    { f: 13, t: 1, day: 8, status: "BOOKED", crop: "groundnut" },
  ];

  const yearCounters = new Map<string, number>();
  const sampleCounters = new Map<string, number>();
  let reportsPublished = 0;

  for (const p of plans) {
    const farmerSeed = FARMERS[p.f];
    const farmer = farmers[p.f];
    const farm = farmer.farms[p.farm ?? 0];
    const test = tests[p.t];
    const labCode = farmerSeed.lab;
    let date = addDays(TODAY, p.day);
    if (weekday(date) === 0) date = addDays(date, p.day < 0 ? -1 : 1);
    if (p.day > 0 && date === addDays(TODAY, holidays[labCode])) date = addDays(date, 1);
    const [start, end] = p.pm ? [hm(14), hm(17)] : [hm(10), hm(13)];
    const slotId = await ensureSlot(labCode, date, start, end);
    const slotStart = istInstant(date, start);

    const createdAt = new Date(slotStart.getTime() - (2 + Math.floor(rand() * 6)) * 86_400_000);
    const yy = istDate(createdAt).slice(2, 4);
    const n = (yearCounters.get(yy) ?? 0) + 1;
    yearCounters.set(yy, n);
    const code = `SB-${yy}-${String(n).padStart(5, "0")}`;
    const staffId = staffByLab[labCode];

    const order: BookingStatus[] = ["BOOKED", "SAMPLE_COLLECTED", "IN_TESTING", "REPORT_READY"];
    const events: { status: BookingStatus; changedById: string; createdAt: Date; note?: string }[] = [{ status: "BOOKED", changedById: farmer.id, createdAt }];
    const sampleAt = new Date(slotStart.getTime() + 35 * 60_000);
    const testingAt = new Date(sampleAt.getTime() + 86_400_000);
    const readyAt = new Date(sampleAt.getTime() + test.turnaroundDays * 86_400_000 - 3 * 3_600_000);
    if (p.status === "CANCELLED") events.push({ status: "CANCELLED", changedById: farmer.id, createdAt: new Date(createdAt.getTime() + 86_400_000) });
    else if (p.status === "NO_SHOW") events.push({ status: "NO_SHOW", changedById: staffId, createdAt: new Date(slotStart.getTime() + 4 * 3_600_000) });
    else {
      const idx = order.indexOf(p.status);
      if (idx >= 1) events.push({ status: "SAMPLE_COLLECTED", changedById: staffId, createdAt: sampleAt });
      if (idx >= 2) events.push({ status: "IN_TESTING", changedById: staffId, createdAt: testingAt });
      if (idx >= 3) events.push({ status: "REPORT_READY", changedById: staffId, createdAt: readyAt });
    }

    const booking = await prisma.booking.create({
      data: {
        code,
        farmerId: farmer.id,
        farmId: farm.id,
        slotId,
        testTypeId: test.id,
        plannedCrop: p.crop,
        status: p.status,
        paymentStatus: p.pay ?? "PENDING",
        notes: p.notes ?? null,
        createdById: farmer.id,
        createdAt,
        events: { create: events },
      },
    });
    if (p.status !== "CANCELLED") await prisma.slot.update({ where: { id: slotId }, data: { bookedCount: { increment: 1 } } });

    if (["SAMPLE_COLLECTED", "IN_TESTING", "REPORT_READY"].includes(p.status)) {
      const prefix = `MC-${labCode}-${istDate(sampleAt).replace(/-/g, "").slice(2)}-`;
      const sn = (sampleCounters.get(prefix) ?? 0) + 1;
      sampleCounters.set(prefix, sn);
      await prisma.sample.create({
        data: { bookingId: booking.id, sampleCode: `${prefix}${String(sn).padStart(3, "0")}`, collectedAt: sampleAt, collectedById: staffId, depthCm: pick([15, 15, 15, 20]), condition: pick(["NORMAL", "NORMAL", "MOIST", "DRY"]) },
      });
    }

    const params = test.parameters as string[];
    if (p.status === "REPORT_READY") {
      const values = soilValues(labCode, params, p.tweak ?? 0);
      const ratings = rateAll(values);
      reportsPublished++;
      await prisma.report.create({
        data: {
          bookingId: booking.id,
          values,
          ratings,
          recommendations: buildRecommendations(ratings, p.crop) as never,
          remarks: rand() > 0.5 ? "Sample received in good condition." : null,
          verifyCode: `DEMO${String(reportsPublished).padStart(4, "0")}`,
          publishedAt: readyAt,
          verifiedById: staffId,
          version: 1,
          isCurrent: true,
          createdAt: testingAt,
        },
      });
    } else if (p.status === "IN_TESTING" && rand() > 0.4) {
      const values = soilValues(labCode, params.slice(0, Math.ceil(params.length / 2)));
      const ratings = rateAll(values);
      await prisma.report.create({ data: { bookingId: booking.id, values, ratings, recommendations: buildRecommendations(ratings, p.crop) as never, version: 1, isCurrent: false, createdAt: testingAt } });
    }
  }

  // ---- Notifications for the main demo farmer.
  const ramesh = farmers[0];
  const rameshBookings = await prisma.booking.findMany({ where: { farmerId: ramesh.id }, include: { slot: { include: { lab: true } }, reports: true }, orderBy: { createdAt: "desc" } });
  const upcoming = rameshBookings.find((b) => b.status === "BOOKED");
  const latestReport = rameshBookings.find((b) => b.status === "REPORT_READY" && b.reports.length);
  if (upcoming) {
    await prisma.notification.create({ data: { userId: ramesh.id, type: "booking_confirmed", title: "Booking confirmed", body: `Your soil test ${upcoming.code} is booked at ${upcoming.slot.lab.name}.`, params: { code: upcoming.code, lab: upcoming.slot.lab.name, date: upcoming.slot.date, time: upcoming.slot.startTime }, link: `/app/bookings?highlight=${upcoming.id}`, createdAt: upcoming.createdAt } });
  }
  if (latestReport) {
    await prisma.notification.create({ data: { userId: ramesh.id, type: "report_ready", title: "Your soil report is ready", body: `Report for booking ${latestReport.code} is ready. Open it to see your results and advice.`, params: { code: latestReport.code }, link: `/app/reports/${latestReport.reports[0].id}`, createdAt: latestReport.reports[0].publishedAt ?? new Date() } });
  }

  await prisma.auditLog.create({ data: { actorId: admin.id, action: "seed", entity: "system", details: { note: "Demo data loaded" } } });

  const counts = {
    labs: await prisma.lab.count(),
    users: await prisma.user.count(),
    slots: await prisma.slot.count(),
    bookings: await prisma.booking.count(),
    reports: await prisma.report.count({ where: { publishedAt: { not: null } } }),
  };
  console.log("Done:", counts);
  console.log("Demo logins (OTP is printed in the server console and shown on screen in dev):");
  console.log("  Admin  9000000001 · Staff Nashik 9000000002 · Staff Ludhiana 9000000003 · Farmer 9800000001");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
