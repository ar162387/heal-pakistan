import type { PublicChapter } from "@/types/chapters";
import type { regions } from "../data";
// Simplified vector paths from the Survey of Pakistan political map.
import nationalMap from "../assets/pakistan-political-map.json";
// Locally projected WFP district geometry, with OpenStreetMap detail within Islamabad.
import maps from "../assets/chapter-maps.json";

type Region = (typeof regions)[number];
type MappedRegion = keyof typeof maps;

const districtSource = "https://atlas.geospatial.wfp.org/server/rest/services/Hosted/pak_bnd_adm3district_aha_usda/FeatureServer/info/iteminfo";
const politicalSource = "https://pedokp.gov.pk/wp-content/uploads/2024/04/politicalmapPakistan.pdf";

const cityLabels = {
  islamabad: { name: "Islamabad", y: 85, chapter: /./ },
  punjab: { name: "Rawalpindi", y: 63, chapter: /\brawalpindi\b|pm[aá]s.*arid/i },
  sindh: { name: "Hyderabad", y: 195, chapter: /\bhyderabad\b/i },
} as const;

const kashmirLabelPositions: Record<string, number> = {
  Neelum: 72, Muzaffarabad: 122, "Jhelum Valley": 160, Bagh: 188,
  Haveli: 190, Poonch: 224, Sudhnoti: 241, Kotli: 273, Mirpur: 311, Bhimber: 338,
};
const kashmirWest = new Set(["Muzaffarabad", "Bagh", "Sudhnoti", "Mirpur"]);

function ChapterCallout({ name, count, marker, x, y, width = 142 }: {
  name: string | readonly [string, string];
  count: number;
  marker: number[];
  x: number;
  y: number;
  width?: number;
}) {
  const lines = typeof name === "string" ? [name] : name;
  const secondLine = lines.length > 1;
  const inset = secondLine ? 8 : 0;
  const textY = y - inset + (count ? -3 : 5);

  return (
    <g>
      <path className="site-map__leader site-map__leader--chapter" d={`M${marker[0]} ${marker[1]}L${x - 25} ${y}H${x}`} />
      <circle className="site-map__pin" cx={marker[0]} cy={marker[1]} r="6.5" />
      <rect className="site-map__callout" x={x} y={y - 23 - inset} width={width} height={46 + inset * 2} rx="3" />
      <text className="site-map__city">
        {lines.map((label, index) => <tspan key={label} x={x + 11} y={textY + index * 17}>{label}</tspan>)}
      </text>
      {count > 0 && <text className="site-map__city-count" x={x + 11} y={textY + lines.length * 17}>{count} {count === 1 ? "chapter" : "chapters"}</text>}
    </g>
  );
}

function DistrictLabels({ map, region }: { map: (typeof maps)[MappedRegion]; region: MappedRegion }) {
  return map.labels.map(({ text, at: [x, y] }) => {
    if (region !== "ajk") return <text className="site-map__district" key={text} x={x} y={y} textAnchor="middle">{text}</text>;

    const west = kashmirWest.has(text);
    const end = west ? 166 : 356;
    const labelY = kashmirLabelPositions[text] ?? y;
    return (
      <g key={text}>
        <path className="site-map__leader" d={`M${x} ${y}L${west ? 184 : 338} ${labelY}H${end}`} />
        <circle className="site-map__district-dot" cx={x} cy={y} r="2.5" />
        <text className="site-map__district" x={end + (west ? -6 : 6)} y={labelY + 4} textAnchor={west ? "end" : "start"}>{text}</text>
      </g>
    );
  });
}

function RegionalMap({ region, chapters, name }: { region: MappedRegion; chapters: PublicChapter[]; name: string }) {
  const map = maps[region];
  const city = region === "ajk" ? null : cityLabels[region];
  const cityCount = city && (region === "islamabad" ? chapters.length : chapters.filter((chapter) => city.chapter.test(chapter.name)).length);
  const marker = map.marker;
  return (
    <figure className="site-map" key={region}>
      <svg className="site-map__canvas" viewBox="0 0 560 380" role="img" aria-label={`Map of ${name} showing regional boundaries`}>
        {map.areas.map(({ name: district, d, fill }) => (
          <path key={district} className="site-map__district-shape" d={d} fill={fill} fillRule="evenodd">
            <title>{district}</title>
          </path>
        ))}
        {map.water.map((d) => <path key={d} className="site-map__water" d={d} />)}
        {map.roads.map((d) => <path key={d} className="site-map__road" d={d} />)}
        <path className="site-map__outline" d={map.outline} />
        <DistrictLabels map={map} region={region} />
        {city && marker && (
          <ChapterCallout name={city.name} count={cityCount ?? 0} marker={marker} x={390} y={city.y} />
        )}
      </svg>
      <figcaption>
        <span>{region === "ajk" ? "Chapter count shown for the whole region" : region === "islamabad" ? "Capital territory, major roads and water" : "District boundaries"}</span>
        <span><a href={districtSource} target="_blank" rel="noreferrer">WFP boundary data</a>{region === "islamabad" && <> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></>}</span>
      </figcaption>
    </figure>
  );
}

const nationalCallouts = [
  { id: "ajk", name: ["Azad Jammu &", "Kashmir"] as const, marker: [292, 100], y: 68 },
  { id: "islamabad", name: "Islamabad", marker: [281, 106], y: 140 },
  { id: "punjab", name: "Punjab", marker: [251, 182], y: 212 },
  { id: "sindh", name: "Sindh", marker: [184, 286], y: 284 },
];

function NationalMap({ groups }: { groups: Record<string, PublicChapter[]> }) {
  return (
    <figure className="site-map">
      <svg className="site-map__canvas" viewBox="0 0 560 380" role="img" aria-label="Political map of Pakistan with chapter totals by region">
        <defs>
          <pattern id="site-disputed-hatch" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(35)">
            <rect width="7" height="7" fill="#ede9df" />
            <path d="M0 0V7" stroke="#c5bcaa" strokeWidth="1.2" />
          </pattern>
          <linearGradient id="site-frontier-fade" gradientUnits="userSpaceOnUse" x1="341" x2="405">
            <stop offset="0%" stopColor="white" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <mask id="site-frontier-mask"><rect width="100%" height="100%" fill="url(#site-frontier-fade)" /></mask>
        </defs>
        {nationalMap.areas.map(({ id, d, fill }) => id === "disputed" ? (
          <path key={id} d={d} fill="url(#site-disputed-hatch)" mask="url(#site-frontier-mask)" fillRule="evenodd" />
        ) : (
          <path key={id} className="site-map__district-shape" d={d} fill={fill} fillRule="evenodd" />
        ))}
        <path className="site-map__river" d={nationalMap.rivers} />
        <path className="site-map__outline" d={nationalMap.border} />
        <path className="site-map__working-boundary" d={nationalMap.workingBoundary} />
        <path className="site-map__loc" d={nationalMap.loc} />
        <path className="site-map__leader" d="M252 84L194 70H175" />
        <text className="site-map__district" x="170" y="74" textAnchor="end">Khyber Pakhtunkhwa</text>
        <text className="site-map__district" x="286" y="49" textAnchor="middle">Gilgit-Baltistan</text>
        <text className="site-map__district" x="128" y="241" textAnchor="middle">Balochistan</text>
        <text className="site-map__water-label" x="92" y="341">Arabian Sea</text>
        {nationalCallouts.map(({ id, ...callout }) => (
          <ChapterCallout key={id} {...callout} count={groups[id]?.length ?? 0} x={370} width={175} />
        ))}
      </svg>
      <figcaption>
        <span className="site-map__legend"><span className="site-map__legend-loc">Line of Control</span><span className="site-map__legend-disputed">Disputed territory</span></span>
        <a href={politicalSource} target="_blank" rel="noreferrer">Survey of Pakistan map</a>
      </figcaption>
    </figure>
  );
}

export function ChapterMap({ region, groups }: { region?: Region; groups: Record<string, PublicChapter[]> }) {
  if (!region) return <NationalMap groups={groups} />;
  if (region.id === "other") return null;
  return <RegionalMap region={region.id} chapters={groups[region.id]} name={region.name} />;
}
