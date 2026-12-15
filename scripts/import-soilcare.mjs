// Converts the SOIL CARE dataset collection (CSV files) into cleaned JSON used by the app.
//   node scripts/import-soilcare.mjs "<path to SOIL_CARE_DATA folder>"
// Writes src/data/soilcare/*.json and copies the original CSV/PDF files to public/datasets/soilcare/.
// Nothing is invented: "Not Available" becomes null. For real soil results the raw value and unit are kept
// verbatim; a standardised value is added only where the dataset's own data quality report gives the rule.
import fs from "node:fs";
import path from "node:path";

const src = process.argv[2];
if (!src || !fs.existsSync(path.join(src, "01_LABORATORY_DIRECTORY"))) {
  console.error('Usage: node scripts/import-soilcare.mjs "<path to SOIL_CARE_DATA>"');
  process.exit(1);
}
const OUT = "src/data/soilcare";
const PUB = "public/datasets/soilcare";
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(PUB, { recursive: true });

// ---------- CSV ----------
function parseCsv(text) {
  text = text.replace(/^﻿/, "");
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}
const load = (rel) => parseCsv(fs.readFileSync(path.join(src, rel), "utf8"));
const NA = (v) => (v === undefined || v === "" || /^not available/i.test(v) || /^not applicable$/i.test(v) ? null : v);
const num = (v) => {
  const n = Number(NA(v));
  return NA(v) === null || !Number.isFinite(n) ? null : n;
};
const write = (name, data) => {
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(data));
  console.log(`  ${name}: ${Array.isArray(data) ? data.length + " records" : "ok"}`);
};
const slug = (s) => s.toLowerCase().replace(/\([^)]*\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// ---------- A. Labs (real) ----------
const labs = load("01_LABORATORY_DIRECTORY/india_soil_testing_labs.csv").map((r) => ({
  id: r.laboratory_id,
  name: r.laboratory_name,
  category: r.laboratory_category,
  ownership: r.ownership,
  state: r.state,
  district: NA(r.district),
  city: NA(r.city_or_village),
  address: NA(r.complete_postal_address),
  pin: NA(r.pin_code),
  lat: num(r.latitude),
  lng: num(r.longitude),
  phone: NA(r.contact_number),
  email: NA(r.official_email),
  website: NA(r.official_website),
  nabl: r.nabl_accreditation_status === "Accredited",
  accreditationNo: NA(r.accreditation_number),
  operatingStatus: NA(r.operating_status),
  facilities: NA(r.available_soil_testing_facilities),
  parameters: NA(r.available_testing_parameters),
  collection: NA(r.sample_collection_facilities),
  submission: NA(r.sample_submission_facilities),
  delivery: NA(r.report_delivery_method),
  verification: r.verification_status,
  sourceUrl: NA(r.source_url),
  retrieved: r.retrieval_date,
}));

// ---------- B. Parameters (real) ----------
const APP_PARAM = { pH: "ph", EC: "ec", OC: "oc", N: "n", P: "p", K: "k", S: "s", Zn: "zn", Fe: "fe", Cu: "cu", Mn: "mn", B: "b" };
const parameters = load("02_SOIL_PARAMETERS/soil_testing_parameters.csv").map((r) => ({
  id: r.parameter_id,
  slug: slug(r.parameter_name),
  name: r.parameter_name,
  category: r.category,
  abbreviation: r.abbreviation,
  appKey: APP_PARAM[r.abbreviation] ?? null,
  description: r.description,
  unit: r.measurement_unit,
  basis: NA(r.elemental_vs_oxide_basis),
  method: r.lab_testing_method,
  equipment: NA(r.lab_equipment_required),
  ranges: r.typical_interpretation_ranges,
  classification: r.low_medium_high_classification,
  significance: r.agricultural_significance,
  deficiency: NA(r.deficiency_effects),
  excess: NA(r.excess_effects),
  corrective: NA(r.corrective_measures),
  crops: NA(r.relevant_crops),
  reference: NA(r.official_reference),
  sourceUrl: NA(r.source_url),
}));

// ---------- C. Real soil test results ----------
const KEY = { pH: "ph", EC: "ec", OC: "oc", N: "n", P: "p", K: "k", S: "s", Zn: "zn", Fe: "fe", Cu: "cu", Mn: "mn" };
const APP_UNIT = { ph: "", ec: "dS/m", oc: "%", n: "kg/ha", p: "kg/ha", k: "kg/ha", s: "mg/kg", zn: "mg/kg", fe: "mg/kg", cu: "mg/kg", mn: "mg/kg" };
const round = (v) => Math.round(v * 1000) / 1000;
/** Standardise to the unit the app rates in, using only the rules in the dataset's data quality report. */
function standardise(param, value, unit, flag) {
  const key = KEY[param];
  if (!key) return null; // texture, WHC, bulk density, CaCO3, Total_*: shown, never compared
  if (flag.startsWith("INFO_TOTAL_NUTRIENT") || flag.startsWith("FLAG_")) return null; // total fraction or anomalous unit
  if (/total k/i.test(unit)) return null;
  const u = unit.toLowerCase();
  if (key === "oc" && flag.includes("g_kg")) return { value: round(value / 10), unit: "%", note: "g/kg ÷ 10" };
  if (key === "ec" && flag.includes("uS_cm")) return { value: round(value / 1000), unit: "dS/m", note: "µS/cm ÷ 1000" };
  if (key === "p" && u.includes("p2o5")) return { value: round(value * 0.436), unit: "kg/ha", note: "P₂O₅ × 0.436" };
  if (key === "k" && u.includes("k2o")) return { value: round(value * 0.83), unit: "kg/ha", note: "K₂O × 0.830" };
  if (["n", "p", "k"].includes(key) && u.startsWith("mg/kg")) return { value: round(value * 2.24), unit: "kg/ha", note: "mg/kg × 2.24" };
  if (key === "s" && u.startsWith("kg/ha")) return { value: round(value / 2.24), unit: "mg/kg", note: "kg/ha ÷ 2.24" };
  if (flag !== "PASS" && flag !== "INFO_STRONGLY_ALKALINE") return null;
  return { value, unit: APP_UNIT[key], note: null };
}
const resultRows = load("03_REAL_SOIL_TEST_RESULTS/real_soil_test_results.csv");
const samplesById = new Map();
for (const r of resultRows) {
  let s = samplesById.get(r.sample_id);
  if (!s) {
    s = {
      id: r.sample_id,
      originalId: NA(r.original_sample_id),
      institution: NA(r.source_institution),
      state: r.state,
      district: NA(r.district),
      location: NA(r.location),
      lat: num(r.latitude),
      lng: num(r.longitude),
      collected: NA(r.collection_date),
      depth: NA(r.sample_depth),
      crop: NA(r.crop),
      soilType: NA(r.soil_type),
      source: r.source_dataset,
      sourceUrl: NA(r.source_url),
      license: NA(r.license),
      measurements: [],
    };
    samplesById.set(r.sample_id, s);
  }
  const value = Number(r.measured_value);
  s.measurements.push({
    param: r.measurement_parameter,
    key: KEY[r.measurement_parameter] ?? null,
    value,
    unit: r.unit.replace(/�|�/g, "µ"),
    method: NA(r.lab_method),
    flag: r.quality_flag,
    std: Number.isFinite(value) ? standardise(r.measurement_parameter, value, r.unit, r.quality_flag) : null,
  });
}
const samples = [...samplesById.values()];

// ---------- E. Crops (real) ----------
const CROP_KEY = {
  "CROP-01": "paddy", "CROP-02": "wheat", "CROP-03": "maize", "CROP-04": "ragi", "CROP-05": "sugarcane", "CROP-06": "cotton",
  "CROP-07": "groundnut", "CROP-08": "coconut", "CROP-10": "banana", "CROP-11": "blackpepper", "CROP-12": "cardamom",
  "CROP-13": "tea", "CROP-14": "coffee", "CROP-15": "tomato", "CROP-16": "potato", "CROP-17": "onion", "CROP-18": "chickpea",
  "CROP-19": "pigeonpea", "CROP-20": "greengram", "CROP-21": "blackgram",
};
const firstRange = (t) => {
  const m = /(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)/.exec(t ?? "");
  return m ? [Number(m[1]), Number(m[2])] : [null, null];
};
const crops = load("05_CROP_REFERENCE/crop_soil_requirements.csv").map((r) => {
  const [phMin, phMax] = firstRange(r.preferred_soil_ph_range);
  const ec = /<\s*(\d+(?:\.\d+)?)\s*dS\/m/.exec(r.optimal_ec_limit);
  return {
    id: r.crop_id,
    slug: slug(r.crop_name),
    name: r.crop_name,
    scientificName: NA(r.scientific_name),
    category: r.crop_category,
    appKey: CROP_KEY[r.crop_id] ?? null,
    soils: NA(r.suitable_soil_types),
    phRange: r.preferred_soil_ph_range,
    phMin,
    phMax,
    ecLimit: r.optimal_ec_limit,
    ecMax: ec ? Number(ec[1]) : null,
    npk: NA(r.nutrient_requirements_npk),
    micronutrients: NA(r.key_micronutrient_needs),
    symptoms: NA(r.nutrient_deficiency_symptoms),
    irrigation: NA(r.irrigation_requirements),
    notes: NA(r.soil_suitability_notes),
    amendments: NA(r.recommended_soil_amendments),
    fertiliser: NA(r.fertilizer_recommendations),
    states: NA(r.major_growing_states_india),
    reference: NA(r.official_reference),
    sourceUrl: NA(r.source_url),
  };
});

// ---------- D + F. Synthetic demonstration data ----------
const demo = {
  farmers: load("04_FARMER_AND_FARMLAND/farmer_profiles.csv").map((r) => ({
    id: r.farmer_id, state: r.state, district: r.district, village: r.village_or_taluk, ageGroup: r.age_group,
    occupation: r.agricultural_occupation, experienceYears: num(r.farming_experience_years), ownership: r.farm_ownership_category,
    holding: r.landholding_size_class,
  })),
  farmlands: load("04_FARMER_AND_FARMLAND/farmland_details.csv").map((r) => ({
    id: r.farmland_id, farmerId: r.farmer_id, areaHa: num(r.farm_area), soilType: NA(r.soil_type), irrigation: NA(r.irrigation_source),
    location: NA(r.geographic_location), crop: NA(r.crop_cultivated), previousCrop: NA(r.previous_crop), season: NA(r.current_cropping_season),
  })),
  appointments: load("06_DEMONSTRATION_DATA/demonstration_appointments.csv").map((r) => ({
    id: r.appointment_id, farmerId: r.farmer_id, farmlandId: r.farmland_id, labId: r.laboratory_id, date: r.appointment_date,
    slot: r.requested_time_slot, method: r.sample_collection_method, stage: r.workflow_stage_label, sampleId: NA(r.sample_id), reportId: NA(r.report_id),
  })),
  reports: load("06_DEMONSTRATION_DATA/demonstration_reports.csv").map((r) => ({
    id: r.report_id, appointmentId: r.appointment_id, generated: r.report_generated_date, published: NA(r.report_published_date),
    status: r.report_publication_status, crop: r.target_crop, rating: r.soil_health_rating, amendments: NA(r.recommended_amendments),
    advisory: NA(r.fertilizer_advisory_summary),
    values: { ph: num(r.soil_ph), ec: num(r.ec_ds_m), oc: num(r.organic_carbon_pct), n: num(r.available_n_kg_ha), p: num(r.available_p_kg_ha),
      k: num(r.available_k_kg_ha), s: num(r.available_s_mg_kg), zn: num(r.dtpa_zn_mg_kg), fe: num(r.dtpa_fe_mg_kg), b: num(r.hot_water_b_mg_kg) },
  })),
};

// Open-access repositories catalogued in data_quality_report.pdf §4 (for future bulk ingestion).
const repositories = [
  { name: "IndSoilSpec-Lab: A National-Scale Soil Nutrient Dataset for India", license: "Open Access (verify exact CC license on the record)", url: "https://zenodo.org/records/21204735" },
  { name: "AgriNet: A Soil Fertility Dataset for Deep Learning-Based Fertilizer Recommendation in Rice Cultivation", license: "CC BY 4.0", url: "https://data.mendeley.com/datasets/c7tr9j78td" },
  { name: "Physico-chemical properties of soil from six firkas in Dharmapuri district, Tamil Nadu", license: "CC BY 4.0", url: "https://data.mendeley.com/datasets/nm5b82wbmt/3" },
  { name: "Soil properties of degraded and reserve forest areas of Northern Western Ghats (Sahyadri2024)", license: "CC BY 4.0", url: "https://zenodo.org/records/15519844" },
  { name: "Soil properties of evergreen and deciduous forests of the Southern Western Ghats (Anamalai)", license: "CC BY 4.0", url: "https://zenodo.org/records/15227185" },
  { name: "Disturbance regimes, soil depth and seasonal variation on soil properties in a tropical dry forest of Central India", license: "CC BY 4.0", url: "https://figshare.com/articles/dataset/_b_Effects_of_Disturbance_Regimes_Soil_Depth_and_Seasonal_Variation_on_Soil_Properties_and_Microbial_Biomass_in_a_Tropical_Dry_Forest_of_Central_India_b_/29242844" },
  { name: "Parvati Valley, Western Himalaya soil functional traits & nutrient dynamics (2022–2024)", license: "Check portal", url: "https://data.mendeley.com/datasets/ppgsfcj4wb" },
  { name: "Google Research India Soil Health Card scraper (archived)", license: "Apache-2.0", url: "https://github.com/google-research-datasets/india-soil-health-card" },
  { name: "Pune District SHC organic fertilizer dataset", license: "CC BY 4.0", url: "https://data.mendeley.com/datasets/hr7vg2vs5x" },
];

const flagCounts = {};
for (const r of resultRows) flagCounts[r.quality_flag] = (flagCounts[r.quality_flag] ?? 0) + 1;
const meta = {
  name: "SOIL CARE Complete Dataset Collection",
  retrieved: labs[0]?.retrieved ?? null,
  counts: { labs: labs.length, parameters: parameters.length, samples: samples.length, measurements: resultRows.length, crops: crops.length,
    demoFarmers: demo.farmers.length, demoFarmlands: demo.farmlands.length, demoAppointments: demo.appointments.length, demoReports: demo.reports.length },
  flagCounts,
  repositories,
  files: [],
};

console.log("Writing JSON:");
write("labs.json", labs);
write("parameters.json", parameters);
write("samples.json", samples);
write("crops.json", crops);
write("demo.json", demo);

// Originals for download (CSV + PDF only).
const copy = [
  ["01_LABORATORY_DIRECTORY/india_soil_testing_labs.csv", "A", "Soil testing laboratories (real)"],
  ["02_SOIL_PARAMETERS/soil_testing_parameters.csv", "B", "Soil testing parameters (real)"],
  ["02_SOIL_PARAMETERS/soil_testing_reference.pdf", "B", "Soil testing parameters reference manual (PDF)"],
  ["03_REAL_SOIL_TEST_RESULTS/real_soil_test_results.csv", "C", "Real soil test results (real)"],
  ["04_FARMER_AND_FARMLAND/farmer_profiles.csv", "D", "Farmer profiles (synthetic)"],
  ["04_FARMER_AND_FARMLAND/farmland_details.csv", "D", "Farmland details (synthetic)"],
  ["05_CROP_REFERENCE/crop_soil_requirements.csv", "E", "Crop–soil requirements (real)"],
  ["06_DEMONSTRATION_DATA/demonstration_appointments.csv", "F", "Demonstration appointments (synthetic)"],
  ["06_DEMONSTRATION_DATA/demonstration_reports.csv", "F", "Demonstration reports (synthetic)"],
  ["07_DOCUMENTATION/README.pdf", "-", "Dataset README (PDF)"],
  ["07_DOCUMENTATION/data_quality_report.pdf", "-", "Data quality report (PDF)"],
];
for (const [rel, dataset, label] of copy) {
  const file = path.basename(rel);
  fs.copyFileSync(path.join(src, rel), path.join(PUB, file));
  meta.files.push({ file, dataset, label, bytes: fs.statSync(path.join(PUB, file)).size });
}
write("meta.json", meta);
console.log(`Copied ${copy.length} original files to ${PUB}`);
