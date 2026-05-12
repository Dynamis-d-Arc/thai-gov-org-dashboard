import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const API_URL = "https://opend.data.go.th/get-ckan/datastore_search";
const RESOURCE_ID = "1be441bc-921a-431b-ae1c-a6eebf6ec807";
const API_KEY = process.env.DATA_GO_TH_API_KEY ?? "GeAcMeNgjl7sVSyis9EIFi9torC5i6mR";
const PAGE_SIZE = 100;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outFile = path.join(root, "public", "data", "gov-orgs.json");

function cleanText(value) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\s+/g, " ").trim();
}

function cleanNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const numeric = Number(String(value).replace(/\.0$/, ""));
  return Number.isFinite(numeric) ? numeric : null;
}

function normalizeWebsite(value) {
  const text = cleanText(value);
  if (!text) return "";
  return text.replace(/^https?:\/\//i, "");
}

function normalizeRecord(record) {
  return {
    id: Number(record._id ?? record.No),
    no: Number(record.No ?? record._id),
    orgNameThai: cleanText(record.OrgNameThai),
    orgNameEnglish: cleanText(record.OrgNameEnglish),
    orgNameAbbr: cleanText(record.OrgNameAbbr),
    orgNameInitial: cleanText(record.OrgNameInitial),
    orgCodeCitizenInfo: cleanText(record.OrgCodeCITIZENinfo),
    orgCodeBudgetBureau2564: cleanText(record.OrgCodeBudgetBureau2564),
    website: normalizeWebsite(record.OrgWebsite),
    currentStatus: cleanText(record.CurrentStatusDetails),
    ministryId: cleanNumber(record.MinistryID),
    ministryNameThai: cleanText(record.MinistryNameThai),
    executivePosition: cleanText(record.TopExecutivePositionName),
    executiveTitleAndOrg: cleanText(record.TopExecutivePositionNameandOrgNameThai),
    majorCategoryByLaw: cleanText(record.MajorCategoryName_byLaw),
    subCategoryByLaw: cleanText(record.SubCategoryName_byLaw),
    majorCategoryByOpdc: cleanText(record.MajoCategoryName_byOPDC),
    subCategoryByOpdc: cleanText(record.SubCategoryName_byOPDC),
    address: cleanText(record.AddressComprehensive),
    postcode: cleanText(record.Postcode).replace(/\.0$/, ""),
    district: cleanText(record.DistrictNameThai),
    province: cleanText(record.ProvinceNameThai),
    phone: cleanText(record.PhoneNumberGeneral),
    supervision: cleanText(record.ExecutiveControlorSupervisionDetails),
    mainMissionId: cleanNumber(record.MainMissionID),
    mainMissionName: cleanText(record.MainMissionName),
    email: cleanText(record.EmailAddress_General),
    juristicPersonStatus: cleanText(record.JuristicPersonStatus)
  };
}

async function fetchPage(offset) {
  const url = new URL(API_URL);
  url.searchParams.set("resource_id", RESOURCE_ID);
  url.searchParams.set("limit", String(PAGE_SIZE));
  url.searchParams.set("offset", String(offset));

  const response = await fetch(url, {
    headers: {
      "api-key": API_KEY
    }
  });

  if (!response.ok) {
    throw new Error(`Data API returned ${response.status} ${response.statusText}`);
  }

  const payload = await response.json();
  if (!payload.success) {
    throw new Error("Data API response was not successful");
  }
  return payload.result;
}

async function main() {
  const records = [];
  let total = Infinity;
  let offset = 0;
  let fields = [];

  while (offset < total) {
    const page = await fetchPage(offset);
    total = page.total;
    fields = page.fields;
    records.push(...page.records.map(normalizeRecord));
    offset += PAGE_SIZE;
  }

  const ministries = new Map();
  const missions = new Map();
  const categories = new Map();
  const provinces = new Map();

  for (const record of records) {
    if (record.ministryNameThai) {
      const key = `${record.ministryId ?? "na"}:${record.ministryNameThai}`;
      ministries.set(key, {
        id: record.ministryId,
        name: record.ministryNameThai,
        orgCount: (ministries.get(key)?.orgCount ?? 0) + 1
      });
    }
    if (record.mainMissionName) {
      missions.set(record.mainMissionName, (missions.get(record.mainMissionName) ?? 0) + 1);
    }
    if (record.subCategoryByOpdc) {
      categories.set(record.subCategoryByOpdc, (categories.get(record.subCategoryByOpdc) ?? 0) + 1);
    }
    if (record.province) {
      provinces.set(record.province, (provinces.get(record.province) ?? 0) + 1);
    }
  }

  const snapshot = {
    source: {
      datasetPage: "https://data.go.th/dataset/governmentnamelist",
      apiUrl: `${API_URL}?resource_id=${RESOURCE_ID}`,
      resourceId: RESOURCE_ID,
      fetchedAt: new Date().toISOString(),
      recordCount: records.length,
      fields: fields.map((field) => field.id)
    },
    ministries: [...ministries.values()].sort((a, b) => (a.id ?? 999) - (b.id ?? 999)),
    aggregates: {
      missions: [...missions.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      categories: [...categories.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      provinces: [...provinces.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
    },
    records: records.sort((a, b) => a.no - b.no)
  };

  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
  console.log(`Wrote ${records.length} records to ${outFile}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
