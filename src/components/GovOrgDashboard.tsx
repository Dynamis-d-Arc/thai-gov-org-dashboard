import {
  Building2,
  Download,
  ExternalLink,
  Filter,
  LocateFixed,
  Maximize2,
  Network,
  Search,
  Sparkles,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import type { GovOrgRecord, GovOrgSnapshot } from "@/data/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const chartColors = ["#0f766e", "#c2410c", "#2563eb", "#7c3aed", "#ca8a04", "#059669"];

type NetworkNode = {
  id: string;
  label: string;
  type: "root" | "ministry" | "region" | "org";
  x: number;
  y: number;
  radius: number;
  count?: number;
  parentId?: string;
  record?: GovOrgRecord;
};

type EsgTag = {
  key: "E" | "S" | "G";
  label: "Environmental" | "Social" | "Governance";
  className: string;
};

const esgTagConfig: Record<EsgTag["key"], EsgTag> = {
  E: {
    key: "E",
    label: "Environmental",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800"
  },
  S: {
    key: "S",
    label: "Social",
    className: "border-sky-200 bg-sky-50 text-sky-800"
  },
  G: {
    key: "G",
    label: "Governance",
    className: "border-violet-200 bg-violet-50 text-violet-800"
  }
};

function normalize(value: string) {
  return value.toLocaleLowerCase("th-TH").trim();
}

function getWebsiteUrl(website: string) {
  if (!website) return "";
  return website.startsWith("http") ? website : `https://${website}`;
}

function compactLabel(label: string, maxLength = 30) {
  if (label.length <= maxLength) return label;
  return `${label.slice(0, maxLength - 1)}...`;
}

function getEsgTags(record: GovOrgRecord): EsgTag[] {
  const text = normalize(
    [
      record.orgNameThai,
      record.orgNameEnglish,
      record.orgNameInitial,
      record.ministryNameThai,
      record.mainMissionName,
      record.majorCategoryByLaw,
      record.subCategoryByLaw,
      record.majorCategoryByOpdc,
      record.subCategoryByOpdc,
      record.executivePosition
    ].join(" ")
  );
  const tags = new Set<EsgTag["key"]>();

  if (
    /สิ่งแวดล้อม|ทรัพยากรธรรมชาติ|พลังงาน|น้ำ|ป่า|ประมง|เกษตร|อุตุนิยม|นิวเคลียร์|environment|energy|water|forest|fishery|agriculture|climate|pollution/.test(
      text
    )
  ) {
    tags.add("E");
  }

  if (
    /สังคม|การศึกษา|สาธารณสุข|แรงงาน|สวัสดิการ|วัฒนธรรม|ผู้บริโภค|เด็ก|เยาวชน|คนพิการ|สุขภาพ|university|education|health|labor|labour|welfare|consumer|culture|social/.test(
      text
    )
  ) {
    tags.add("S");
  }

  if (
    /กฎหมาย|ยุติธรรม|ตรวจสอบ|งบประมาณ|คลัง|บัญชี|กรม|สำนักงาน|คณะกรรมการ|เลขาธิการ|ราชการ|governance|law|justice|audit|budget|treasury|committee|secretariat|administration/.test(
      text
    )
  ) {
    tags.add("G");
  }

  if (tags.size === 0) tags.add("G");
  return [...tags].map((tag) => esgTagConfig[tag]);
}

function getThaiRegion(province: string) {
  const normalizedProvince = province.replace(/^จังหวัด/, "").replace(/^เขต/, "").trim();
  const north = new Set([
    "เชียงใหม่",
    "เชียงราย",
    "ลำปาง",
    "ลำพูน",
    "แม่ฮ่องสอน",
    "น่าน",
    "พะเยา",
    "แพร่",
    "อุตรดิตถ์",
    "พิษณุโลก",
    "สุโขทัย",
    "ตาก",
    "กำแพงเพชร",
    "พิจิตร",
    "เพชรบูรณ์",
    "นครสวรรค์",
    "อุทัยธานี"
  ]);
  const northeast = new Set([
    "นครราชสีมา",
    "บุรีรัมย์",
    "สุรินทร์",
    "ศรีสะเกษ",
    "อุบลราชธานี",
    "ยโสธร",
    "ชัยภูมิ",
    "อำนาจเจริญ",
    "หนองบัวลำภู",
    "ขอนแก่น",
    "อุดรธานี",
    "เลย",
    "หนองคาย",
    "มหาสารคาม",
    "ร้อยเอ็ด",
    "กาฬสินธุ์",
    "สกลนคร",
    "นครพนม",
    "มุกดาหาร",
    "บึงกาฬ"
  ]);
  const south = new Set([
    "ชุมพร",
    "ระนอง",
    "สุราษฎร์ธานี",
    "นครศรีธรรมราช",
    "กระบี่",
    "พังงา",
    "ภูเก็ต",
    "พัทลุง",
    "ตรัง",
    "ปัตตานี",
    "สงขลา",
    "สตูล",
    "นราธิวาส",
    "ยะลา"
  ]);
  const east = new Set(["ชลบุรี", "ระยอง", "จันทบุรี", "ตราด", "ฉะเชิงเทรา", "ปราจีนบุรี", "สระแก้ว"]);
  const west = new Set(["กาญจนบุรี", "ราชบุรี", "เพชรบุรี", "ประจวบคีรีขันธ์"]);

  if (province.includes("กรุงเทพ")) return "Bangkok";
  if (north.has(normalizedProvince)) return "Northern Thailand";
  if (northeast.has(normalizedProvince)) return "Northeastern Thailand";
  if (south.has(normalizedProvince)) return "Southern Thailand";
  if (east.has(normalizedProvince)) return "Eastern Thailand";
  if (west.has(normalizedProvince)) return "Western Thailand";
  return "Central Thailand";
}

function buildNetwork(
  records: GovOrgRecord[],
  selectedMinistry: string,
  selectedRegion: string | null
): NetworkNode[] {
  const width = 1100;
  const height = 720;
  const root: NetworkNode = {
    id: "root",
    label: "Thai Government",
    type: "root",
    x: width / 2,
    y: height / 2,
    radius: 46,
    count: records.length
  };

  const grouped = new Map<string, GovOrgRecord[]>();
  for (const record of records) {
    const ministry = record.ministryNameThai || "Unclassified";
    grouped.set(ministry, [...(grouped.get(ministry) ?? []), record]);
  }

  const ministries = [...grouped.entries()].sort((a, b) => b[1].length - a[1].length);
  const visibleMinistries =
    selectedMinistry === "all"
      ? ministries
      : ministries.filter(([name]) => name === selectedMinistry);

  const nodes = [root];
  const ministryRadius = selectedMinistry === "all" ? 300 : 190;

  visibleMinistries.forEach(([ministry, orgs], index) => {
    const angle = (Math.PI * 2 * index) / Math.max(visibleMinistries.length, 1) - Math.PI / 2;
    const x = root.x + Math.cos(angle) * ministryRadius;
    const y = root.y + Math.sin(angle) * ministryRadius;
    const ministryNode: NetworkNode = {
      id: `ministry:${ministry}`,
      label: ministry,
      type: "ministry",
      x,
      y,
      radius: Math.min(35, 18 + Math.sqrt(orgs.length) * 4),
      count: orgs.length
    };
    nodes.push(ministryNode);

    const shouldGroupByRegion = selectedMinistry !== "all" && orgs.length >= 40;
    if (shouldGroupByRegion) {
      const regionGroups = new Map<string, GovOrgRecord[]>();
      for (const record of orgs) {
        const region = getThaiRegion(record.province || "Unknown");
        regionGroups.set(region, [...(regionGroups.get(region) ?? []), record]);
      }

      const regions = [...regionGroups.entries()].sort((a, b) => b[1].length - a[1].length);
      regions.forEach(([region, regionOrgs], regionIndex) => {
        const regionAngle = (Math.PI * 2 * regionIndex) / Math.max(regions.length, 1) - Math.PI / 2;
        const regionX = ministryNode.x + Math.cos(regionAngle) * 210;
        const regionY = ministryNode.y + Math.sin(regionAngle) * 210;
        const regionId = `region:${region}`;
        nodes.push({
          id: regionId,
          label: region,
          type: "region",
          x: regionX,
          y: regionY,
          radius: Math.min(28, 14 + Math.sqrt(regionOrgs.length) * 3),
          count: regionOrgs.length,
          parentId: ministryNode.id
        });

        const isSelectedRegion = selectedRegion === region;
        const previewLimit = selectedRegion ? 0 : 3;
        const visibleRegionOrgs = isSelectedRegion
          ? regionOrgs
          : regionOrgs.slice(0, previewLimit);

        visibleRegionOrgs.forEach((record, orgIndex) => {
          const visibleOrgCount = visibleRegionOrgs.length;
          const orgAngle =
            (Math.PI * 2 * orgIndex) / Math.max(visibleOrgCount, 1) -
            Math.PI / 2 +
            regionIndex * 0.09;
          const ring = Math.floor(orgIndex / 12);
          const spread = isSelectedRegion ? 96 + ring * 58 : 78;
          nodes.push({
            id: `org:${record.id}`,
            label: record.orgNameAbbr || record.orgNameThai,
            type: "org",
            x: regionX + Math.cos(orgAngle) * spread,
            y: regionY + Math.sin(orgAngle) * spread,
            radius: 7,
            parentId: regionId,
            record
          });
        });
      });
      return;
    }

    const limit = selectedMinistry === "all" ? 3 : orgs.length;
    orgs.slice(0, limit).forEach((record, orgIndex) => {
      const visibleOrgCount = Math.min(orgs.length, limit);
      const focusedAngle = (Math.PI * 2 * orgIndex) / Math.max(visibleOrgCount, 1) - Math.PI / 2;
      const ring = selectedMinistry === "all" ? 0 : Math.floor(orgIndex / 18);
      const orgAngle =
        selectedMinistry === "all"
          ? angle + (orgIndex - visibleOrgCount / 2) * 0.14
          : focusedAngle + ring * 0.14;
      const spread = selectedMinistry === "all" ? 112 : 112 + ring * 46;
      nodes.push({
        id: `org:${record.id}`,
        label: record.orgNameAbbr || record.orgNameThai,
        type: "org",
        x: ministryNode.x + Math.cos(orgAngle) * spread,
        y: ministryNode.y + Math.sin(orgAngle) * spread,
        radius: 7,
        parentId: ministryNode.id,
        record
      });
    });
  });

  return nodes;
}

function NetworkGraph({
  records,
  selectedMinistry,
  selectedRegion,
  activeNodeId,
  onSelect
}: {
  records: GovOrgRecord[];
  selectedMinistry: string;
  selectedRegion: string | null;
  activeNodeId: string;
  onSelect: (node: NetworkNode) => void;
}) {
  const nodes = useMemo(
    () => buildNetwork(records, selectedMinistry, selectedRegion),
    [records, selectedMinistry, selectedRegion]
  );
  const [zoom, setZoom] = useState(1);
  const root = nodes[0];
  const ministries = nodes.filter((node) => node.type === "ministry");
  const regions = nodes.filter((node) => node.type === "region");
  const orgs = nodes.filter((node) => node.type === "org");
  const canvasWidth = 1100;
  const canvasHeight = 720;
  const scaledWidth = canvasWidth / zoom;
  const scaledHeight = canvasHeight / zoom;
  const viewBoxX = (canvasWidth - scaledWidth) / 2;
  const viewBoxY = (canvasHeight - scaledHeight) / 2;

  function updateZoom(nextZoom: number) {
    setZoom(Math.min(2.2, Math.max(0.65, Number(nextZoom.toFixed(2)))));
  }

  return (
    <div className="relative h-[460px] overflow-hidden rounded-lg border bg-white md:h-[680px]">
      <svg
        viewBox={`${viewBoxX} ${viewBoxY} ${scaledWidth} ${scaledHeight}`}
        className="h-full w-full touch-pan-y"
        onWheel={(event) => {
          event.preventDefault();
          updateZoom(zoom + (event.deltaY < 0 ? 0.12 : -0.12));
        }}
        role="img"
      >
        <title>Thai government organization network</title>
        {ministries.map((ministry) => (
          <line
            key={`edge-root-${ministry.id}`}
            x1={root.x}
            y1={root.y}
            x2={ministry.x}
            y2={ministry.y}
            stroke="#9fb5ba"
            strokeWidth={2}
          />
        ))}
        {regions.map((region) => {
          const parent = nodes.find((node) => node.id === region.parentId);
          if (!parent) return null;
          return (
            <line
              key={`edge-${region.id}`}
              x1={parent.x}
              y1={parent.y}
              x2={region.x}
              y2={region.y}
              stroke="#a7c5d8"
              strokeWidth={2}
            />
          );
        })}
        {orgs.map((org) => {
          const parent =
            nodes.find((node) => node.id === org.parentId) ??
            ministries.find((node) => node.label === org.record?.ministryNameThai);
          if (!parent) return null;
          return (
            <line
              key={`edge-${org.id}`}
              x1={parent.x}
              y1={parent.y}
              x2={org.x}
              y2={org.y}
              stroke="#cbd5d7"
              strokeWidth={1}
            />
          );
        })}
        {nodes.map((node) => {
          const isActive = activeNodeId === node.id;
          const fill =
            node.type === "root"
              ? "#0f766e"
              : node.type === "ministry"
                ? "#2563eb"
                : node.type === "region"
                  ? "#0891b2"
                  : "#d97706";
          return (
            <g
              key={node.id}
              className="cursor-pointer"
              onClick={() => onSelect(node)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") onSelect(node);
              }}
              role="button"
              tabIndex={0}
            >
              <circle
                cx={node.x}
                cy={node.y}
                r={node.radius + (isActive ? 5 : 0)}
                fill={isActive ? "#fef3c7" : "transparent"}
              />
              <circle cx={node.x} cy={node.y} r={node.radius} fill={fill} opacity={0.92} />
              {node.type !== "org" && (
                <text
                  x={node.x}
                  y={node.y + 5}
                  textAnchor="middle"
                  className="fill-white text-[13px] font-semibold"
                >
                  {node.count}
                </text>
              )}
              <text
                x={node.x}
                y={node.y + node.radius + 18}
                textAnchor="middle"
                className="fill-slate-700 text-[12px] font-medium"
              >
                {compactLabel(node.label, node.type === "org" ? 18 : 24)}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="absolute right-3 top-3 flex overflow-hidden rounded-md border bg-white shadow-sm">
        <Button
          aria-label="Zoom out"
          className="rounded-none border-0"
          size="icon"
          variant="ghost"
          onClick={() => updateZoom(zoom - 0.18)}
        >
          <ZoomOut className="h-4 w-4" />
        </Button>
        <div className="flex h-9 min-w-14 items-center justify-center border-x px-2 text-xs font-medium text-slate-600">
          {Math.round(zoom * 100)}%
        </div>
        <Button
          aria-label="Zoom in"
          className="rounded-none border-0"
          size="icon"
          variant="ghost"
          onClick={() => updateZoom(zoom + 0.18)}
        >
          <ZoomIn className="h-4 w-4" />
        </Button>
        <Button
          aria-label="Reset zoom"
          className="rounded-none border-0"
          size="icon"
          variant="ghost"
          onClick={() => updateZoom(1)}
        >
          <Maximize2 className="h-4 w-4" />
        </Button>
      </div>
      <div className="absolute bottom-3 left-3 flex flex-wrap gap-2">
        <Badge variant="secondary">root</Badge>
        <Badge className="bg-blue-600">ministry</Badge>
        <Badge className="bg-cyan-600">region</Badge>
        <Badge className="bg-amber-600">organization</Badge>
      </div>
    </div>
  );
}

function OrgDetails({ record }: { record?: GovOrgRecord }) {
  if (!record) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Selected Node</CardTitle>
          <CardDescription>Pick a ministry or organization in the network.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const esgTags = getEsgTags(record);

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>{record.orgNameThai}</CardTitle>
            <CardDescription>{record.orgNameEnglish || record.orgNameAbbr}</CardDescription>
          </div>
          <Badge variant="secondary">{record.orgNameInitial || "org"}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="grid gap-3">
          <div>
            <p className="font-medium">Ministry</p>
            <p className="text-muted-foreground">{record.ministryNameThai}</p>
          </div>
          <div>
            <p className="font-medium">Mission</p>
            <p className="text-muted-foreground">{record.mainMissionName || "Not classified"}</p>
          </div>
          <div>
            <p className="font-medium">ESG Tags</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {esgTags.map((tag) => (
                <Badge key={tag.key} className={tag.className} variant="outline">
                  {tag.key} - {tag.label}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="font-medium">Executive</p>
            <p className="text-muted-foreground">{record.executiveTitleAndOrg || "No data"}</p>
          </div>
          <div>
            <p className="font-medium">Location</p>
            <p className="text-muted-foreground">
              {[record.district, record.province, record.postcode].filter(Boolean).join(", ")}
            </p>
          </div>
        </div>
        {record.website && (
          <Button asChild variant="outline" className="w-full">
            <a href={getWebsiteUrl(record.website)} target="_blank" rel="noreferrer">
              <ExternalLink className="h-4 w-4" />
              Website
            </a>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export function GovOrgDashboard() {
  const [snapshot, setSnapshot] = useState<GovOrgSnapshot | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSnapshot() {
      try {
        const response = await fetch("/data/gov-orgs.json", {
          cache: "force-cache",
          signal: controller.signal
        });
        if (!response.ok) {
          throw new Error(`Unable to load government data (${response.status})`);
        }
        const nextSnapshot = (await response.json()) as GovOrgSnapshot;
        setSnapshot(nextSnapshot);
      } catch (error) {
        if (controller.signal.aborted) return;
        setDataError(error instanceof Error ? error.message : "Unable to load government data");
      }
    }

    loadSnapshot();
    return () => controller.abort();
  }, []);

  if (dataError) {
    return (
      <div className="min-h-screen px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <Card>
            <CardHeader>
              <CardTitle>Thai Government Organization Network</CardTitle>
              <CardDescription>{dataError}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => window.location.reload()} variant="outline">
                Reload data
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="min-h-screen px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <Card>
            <CardHeader>
              <CardTitle>Thai Government Organization Network</CardTitle>
              <CardDescription>Loading cached government organization data...</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    );
  }

  return <GovOrgDashboardContent snapshot={snapshot} />;
}

function GovOrgDashboardContent({ snapshot }: { snapshot: GovOrgSnapshot }) {
  const [query, setQuery] = useState("");
  const [selectedMinistry, setSelectedMinistry] = useState("all");
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [activeNodeId, setActiveNodeId] = useState("root");
  const [selectedRecord, setSelectedRecord] = useState<GovOrgRecord | undefined>();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const ministries = snapshot.ministries;
  const filteredRecords = useMemo(() => {
    const search = normalize(query);
    return snapshot.records.filter((record) => {
      const ministryMatch =
        selectedMinistry === "all" || record.ministryNameThai === selectedMinistry;
      const searchMatch =
        !search ||
        normalize(
          [
            record.orgNameThai,
            record.orgNameEnglish,
            record.orgNameAbbr,
            record.ministryNameThai,
            record.mainMissionName,
            record.province,
            ...getEsgTags(record).flatMap((tag) => [tag.key, tag.label])
          ].join(" ")
        ).includes(search);
      return ministryMatch && searchMatch;
    });
  }, [query, selectedMinistry]);

  const ministriesBySize = ministries.slice().sort((a, b) => b.orgCount - a.orgCount);
  const topMinistries = ministriesBySize.slice(0, 8);
  const topMissions = snapshot.aggregates.missions.slice(0, 6);
  const downloadHref = useMemo(
    () =>
      `data:application/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(snapshot, null, 2)
      )}`,
    []
  );
  const selectedMinistryLabel =
    selectedMinistry === "all" ? "All ministries" : selectedMinistry;
  const networkSubtitle =
    selectedRegion && selectedMinistry !== "all"
      ? `Region focus: ${selectedRegion}. Showing all organizations in that region.`
      : selectedMinistry !== "all"
        ? "Select a region node to expand all organizations in that region."
        : "Select a ministry node to focus it.";
  const esgSummary = useMemo(
    () =>
      (["E", "S", "G"] as const).map((key) => {
        const tag = esgTagConfig[key];
        return {
          ...tag,
          count: snapshot.records.filter((record) =>
            getEsgTags(record).some((recordTag) => recordTag.key === key)
          ).length
        };
      }),
    []
  );
  const bangkokShare = snapshot.records.filter((record) =>
    record.province.includes("กรุงเทพ")
  ).length;

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="flex flex-col gap-4 border-b pb-5 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3">
            <Badge variant="outline" className="w-fit bg-white">
              Shared Content to Customer
            </Badge>
            <div>
              <h1 className="text-2xl font-semibold tracking-normal text-slate-950 sm:text-3xl">
                Thai Government Organization Network
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
                A self-contained React dashboard for exploring ministries, missions,
                organizational categories, and contact points from data.go.th.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Card className="min-w-24">
              <CardContent className="p-3">
                <p className="text-xl font-semibold">{snapshot.source.recordCount}</p>
                <p className="text-xs text-muted-foreground">orgs</p>
              </CardContent>
            </Card>
            <Card className="min-w-24">
              <CardContent className="p-3">
                <p className="text-xl font-semibold">{ministries.length}</p>
                <p className="text-xs text-muted-foreground">ministries</p>
              </CardContent>
            </Card>
            <Card className="min-w-24">
              <CardContent className="p-3">
                <p className="text-xl font-semibold">{snapshot.aggregates.missions.length}</p>
                <p className="text-xs text-muted-foreground">missions</p>
              </CardContent>
            </Card>
          </div>
        </header>

        <Tabs defaultValue="network">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <TabsList className="w-full md:w-auto">
              <TabsTrigger value="network" className="flex-1 md:flex-none">
                <Network className="mr-2 h-4 w-4" />
                Network
              </TabsTrigger>
              <TabsTrigger value="insights" className="flex-1 md:flex-none">
                <Sparkles className="mr-2 h-4 w-4" />
                ESG Lens
              </TabsTrigger>
            </TabsList>

            <div className="flex gap-2">
              <div className="relative flex-1 md:w-80 md:flex-none">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  aria-label="Search organizations"
                  className="pl-9"
                  placeholder="Search org, ministry, mission..."
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                aria-label="Toggle filters"
                onClick={() => setFiltersOpen((open) => !open)}
              >
                <Filter className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
            <CollapsibleTrigger className="sr-only">Filters</CollapsibleTrigger>
            <CollapsibleContent>
              <Card className="mt-4">
                <CardContent className="grid gap-3 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                  <label className="text-sm font-medium" htmlFor="ministry-filter">
                    Ministry
                  </label>
                  <select
                    id="ministry-filter"
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                    value={selectedMinistry}
                    onChange={(event) => {
                      setSelectedMinistry(event.target.value);
                      setSelectedRegion(null);
                      setActiveNodeId("root");
                      setSelectedRecord(undefined);
                    }}
                  >
                    <option value="all">All ministries</option>
                    {ministries.map((ministry) => (
                      <option key={ministry.name} value={ministry.name}>
                        {ministry.name} ({ministry.orgCount})
                      </option>
                    ))}
                  </select>
                </CardContent>
              </Card>
            </CollapsibleContent>
          </Collapsible>

          <TabsContent value="network">
            <Card className="mb-5">
              <CardHeader className="gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <CardTitle>Ministry Shortcuts</CardTitle>
                  <CardDescription>
                    The blue ministry nodes in the full network add up to {filteredRecords.length} organizations.
                  </CardDescription>
                </div>
                <Badge variant="muted">{ministries.length} total ministries</Badge>
              </CardHeader>
              <CardContent>
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {ministriesBySize.map((ministry) => (
                    <button
                      key={ministry.name}
                      className="min-w-56 rounded-md border bg-white p-3 text-left text-sm transition-colors hover:bg-muted"
                      onClick={() => {
                        setSelectedMinistry(ministry.name);
                        setSelectedRegion(null);
                        setActiveNodeId("root");
                        setSelectedRecord(undefined);
                      }}
                      type="button"
                    >
                      <span className="block font-medium">{ministry.name}</span>
                      <span className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                        <span>Organizations</span>
                        <Badge variant="muted">{ministry.orgCount}</Badge>
                      </span>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
              <Card>
                <CardHeader className="gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <CardTitle>{selectedMinistryLabel}</CardTitle>
                    <CardDescription>
                      Showing {filteredRecords.length} matching organizations. Select a node to inspect it.
                      <span className="block">{networkSubtitle}</span>
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuery("");
                      setSelectedMinistry("all");
                      setSelectedRegion(null);
                      setSelectedRecord(undefined);
                      setActiveNodeId("root");
                    }}
                  >
                    <LocateFixed className="h-4 w-4" />
                    Reset
                  </Button>
                </CardHeader>
                <CardContent>
                  <NetworkGraph
                    records={filteredRecords}
                    selectedMinistry={selectedMinistry}
                    selectedRegion={selectedRegion}
                    activeNodeId={activeNodeId}
                    onSelect={(node) => {
                      setActiveNodeId(node.id);
                      if (node.type === "root") {
                        setSelectedMinistry("all");
                        setSelectedRegion(null);
                        setSelectedRecord(undefined);
                        return;
                      }
                      if (node.type === "ministry") {
                        setSelectedMinistry(node.label);
                        setSelectedRegion(null);
                        setSelectedRecord(undefined);
                        return;
                      }
                      if (node.type === "region") {
                        setSelectedRegion(node.label);
                        setSelectedRecord(undefined);
                        return;
                      }
                      setSelectedRecord(node.record);
                    }}
                  />
                </CardContent>
              </Card>
              <div className="space-y-5">
                <OrgDetails record={selectedRecord} />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="insights">
            <div className="grid gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Organization Load by Ministry</CardTitle>
                  <CardDescription>Useful for finding coordination-heavy ministry clusters.</CardDescription>
                </CardHeader>
                <CardContent className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topMinistries} layout="vertical" margin={{ left: 48 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" />
                      <YAxis
                        dataKey="name"
                        type="category"
                        tick={{ fontSize: 11 }}
                        width={130}
                      />
                      <Tooltip />
                      <Bar dataKey="orgCount" radius={[0, 4, 4, 0]}>
                        {topMinistries.map((entry, index) => (
                          <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Main Mission Mix</CardTitle>
                  <CardDescription>High-level policy domains represented in the dataset.</CardDescription>
                </CardHeader>
                <CardContent className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={topMissions}
                        dataKey="count"
                        nameKey="name"
                        innerRadius={58}
                        outerRadius={104}
                        paddingAngle={2}
                      >
                        {topMissions.map((entry, index) => (
                          <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>ESG Tag Coverage</CardTitle>
                  <CardDescription>
                    Heuristic tags generated from each organization&apos;s ministry, mission, and name.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-3 md:grid-cols-3">
                  {esgSummary.map((tag) => (
                    <div key={tag.key} className="rounded-lg border bg-white p-4">
                      <Badge className={tag.className} variant="outline">
                        {tag.key} - {tag.label}
                      </Badge>
                      <p className="mt-3 text-2xl font-semibold">{tag.count}</p>
                      <p className="text-sm text-muted-foreground">tagged organizations</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Data-Science Ideas for ESG Users</CardTitle>
                  <CardDescription>
                    Transforming the directory into decision support for disclosure, compliance,
                    and stakeholder mapping.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-lg border p-4">
                    <Building2 className="mb-3 h-5 w-5 text-teal-700" />
                    <p className="font-medium">Regulator map</p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      Tag agencies by ESG topic, regulation type, and reporting requirement to
                      route customer questions to the right government owner.
                    </p>
                  </div>
                  <div className="rounded-lg border p-4">
                    <Network className="mb-3 h-5 w-5 text-blue-700" />
                    <p className="font-medium">Relationship scoring</p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      Enrich nodes with laws, procurement datasets, and public consultations to
                      score likely dependencies between companies and agencies.
                    </p>
                  </div>
                  <div className="rounded-lg border p-4">
                    <Sparkles className="mb-3 h-5 w-5 text-amber-700" />
                    <p className="font-medium">Coverage quality</p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      Monitor missing websites, emails, stale status fields, and location
                      concentration. {bangkokShare} records are Bangkok-linked in this snapshot.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader className="flex-row items-center justify-between">
                  <div>
                    <CardTitle>Data Snapshot</CardTitle>
                    <CardDescription>
                      Fetched from data.go.th resource {snapshot.source.resourceId}.
                    </CardDescription>
                  </div>
                  <Button asChild variant="outline">
                    <a href={downloadHref} download="thai-gov-orgs.json">
                      <Download className="h-4 w-4" />
                      JSON
                    </a>
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3 text-sm sm:grid-cols-3">
                    <div className="rounded-md bg-muted p-3">
                      <p className="text-muted-foreground">Fetched</p>
                      <p className="font-medium">
                        {snapshot.source.fetchedAt
                          ? new Date(snapshot.source.fetchedAt).toLocaleString()
                          : "Pending local fetch"}
                      </p>
                    </div>
                    <div className="rounded-md bg-muted p-3">
                      <p className="text-muted-foreground">Top province</p>
                      <p className="font-medium">
                        {snapshot.aggregates.provinces[0]?.name ?? "No data"}
                      </p>
                    </div>
                    <div className="rounded-md bg-muted p-3">
                      <p className="text-muted-foreground">Top category</p>
                      <p className="font-medium">
                        {snapshot.aggregates.categories[0]?.name ?? "No data"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        <footer className="flex flex-col gap-2 border-t pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>Source: data.go.th government name list dataset.</span>
          <span>{filteredRecords.length} records in current view</span>
        </footer>
      </div>
    </div>
  );
}
