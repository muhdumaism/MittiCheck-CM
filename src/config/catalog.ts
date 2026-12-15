// Ready-made labs and soil test types, shared by the demo seed (seed.ts) and the safe catalogue setup (seed-catalog.ts).

export const LABS = [
  { code: "NSK", name: "Nashik District Soil Testing Laboratory", address: "Krishi Bhavan, Trimbak Road, Nashik 422002", district: "Nashik", state: "Maharashtra", phone: "02532578410", openTime: "09:30", closeTime: "17:30" },
  { code: "LDH", name: "Ludhiana Soil & Water Testing Lab", address: "Near PAU Gate No. 1, Ferozepur Road, Ludhiana 141004", district: "Ludhiana", state: "Punjab", phone: "01612401960", openTime: "09:00", closeTime: "17:00" },
  { code: "VDS", name: "Vidisha Mitti Parikshan Kendra", address: "Krishi Upaj Mandi Campus, Sanchi Road, Vidisha 464001", district: "Vidisha", state: "Madhya Pradesh", phone: "07592232215", openTime: "10:00", closeTime: "17:00" },
];

export const TEST_TYPES = [
  { name: "Basic NPK test", nameHi: "मूल NPK जाँच", description: "pH, EC, organic carbon and the three main nutrients (N, P, K). Good for a quick fertiliser plan.", descriptionHi: "pH, EC, जैविक कार्बन और तीन मुख्य पोषक तत्व (N, P, K)। जल्दी खाद योजना बनाने के लिए अच्छा।", price: 150, turnaroundDays: 5, parameters: ["ph", "ec", "oc", "n", "p", "k"], sortOrder: 1 },
  { name: "Soil Health Card – full (12 parameters)", nameHi: "मृदा स्वास्थ्य कार्ड – पूर्ण (12 मानक)", description: "All 12 Soil Health Card parameters: pH, EC, OC, N, P, K, S, Zn, Fe, Mn, Cu and B.", descriptionHi: "मृदा स्वास्थ्य कार्ड के सभी 12 मानक: pH, EC, OC, N, P, K, S, Zn, Fe, Mn, Cu और B।", price: 300, turnaroundDays: 7, parameters: ["ph", "ec", "oc", "n", "p", "k", "s", "zn", "fe", "mn", "cu", "b"], sortOrder: 2 },
  { name: "Micronutrient panel", nameHi: "सूक्ष्म पोषक तत्व जाँच", description: "Sulphur and micronutrients (Zn, Fe, Mn, Cu, B) with pH and EC. Useful when leaves turn pale or growth is patchy.", descriptionHi: "सल्फर और सूक्ष्म पोषक तत्व (Zn, Fe, Mn, Cu, B), साथ में pH और EC। पत्ते पीले पड़ें या बढ़वार असमान हो तो उपयोगी।", price: 250, turnaroundDays: 6, parameters: ["ph", "ec", "s", "zn", "fe", "mn", "cu", "b"], sortOrder: 3 },
  { name: "Express full test", nameHi: "एक्सप्रेस पूर्ण जाँच", description: "All 12 parameters with priority processing, for when sowing is close.", descriptionHi: "सभी 12 मानक, प्राथमिकता से जाँच – जब बुवाई नज़दीक हो।", price: 450, turnaroundDays: 3, parameters: ["ph", "ec", "oc", "n", "p", "k", "s", "zn", "fe", "mn", "cu", "b"], sortOrder: 4 },
];

/** Two sessions a day, Monday to Saturday. */
export const SESSIONS: [string, string][] = [
  ["10:00", "13:00"],
  ["14:00", "17:00"],
];
export const SLOT_CAPACITY = 8;
