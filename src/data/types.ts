export type GovOrgRecord = {
  id: number;
  no: number;
  orgNameThai: string;
  orgNameEnglish: string;
  orgNameAbbr: string;
  orgNameInitial: string;
  orgCodeCitizenInfo: string;
  orgCodeBudgetBureau2564: string;
  website: string;
  currentStatus: string;
  ministryId: number | null;
  ministryNameThai: string;
  executivePosition: string;
  executiveTitleAndOrg: string;
  majorCategoryByLaw: string;
  subCategoryByLaw: string;
  majorCategoryByOpdc: string;
  subCategoryByOpdc: string;
  address: string;
  postcode: string;
  district: string;
  province: string;
  phone: string;
  supervision: string;
  mainMissionId: number | null;
  mainMissionName: string;
  email: string;
  juristicPersonStatus: string;
};

export type GovOrgSnapshot = {
  source: {
    datasetPage: string;
    apiUrl: string;
    resourceId: string;
    fetchedAt: string;
    recordCount: number;
    fields: string[];
  };
  ministries: Array<{
    id: number | null;
    name: string;
    orgCount: number;
  }>;
  aggregates: {
    missions: Array<{ name: string; count: number }>;
    categories: Array<{ name: string; count: number }>;
    provinces: Array<{ name: string; count: number }>;
  };
  records: GovOrgRecord[];
};
