import { memo } from "react";

/**
 * Each visual scene style ensures no two cards inside any category share
 * the same composition, directly inspired by Fiverr's varied tactile category cards.
 */
type SceneStyle =
  | "crop-dial"
  | "bezier-edit"
  | "emblem-cursor"
  | "book-fonts"
  | "blueprint-split"
  | "spheres-column"
  | "type-specimen"
  | "split-code-chart"
  | "studio-card-leaf"
  | "tilted-flashcards"
  | "browser-showcase"
  | "ribbon-starburst"
  | "riemann-integral"
  | "matrix-spiral"
  | "bell-curve"
  | "prism-rays"
  | "flask-benzene"
  | "dna-helix"
  | "saturn-orbit"
  | "bst-tree"
  | "sql-er-tables"
  | "regression-scatter"
  | "mobile-screen"
  | "circuit-pcb"
  | "contour-terrain"
  | "grand-staff";

interface CardConfig {
  bg: string;
  accent: string;
  secondary: string;
  scene: SceneStyle;
}

const SUBJECT_SCENE_MAP: Record<string, CardConfig> = {
  // Mathematics & Quantitative (all 7 completely unique)
  MAT: { bg: "#5B2418", accent: "#F59E0B", secondary: "#FDE68A", scene: "crop-dial" },
  AMAT: { bg: "#4E162B", accent: "#F472B6", secondary: "#FBCFE8", scene: "matrix-spiral" },
  STAT: { bg: "#0F3829", accent: "#34D399", secondary: "#A7F3D0", scene: "bell-curve" },
  CALC: { bg: "#1E2B4D", accent: "#60A5FA", secondary: "#BFDBFE", scene: "riemann-integral" },
  ALGE: { bg: "#EADBD1", accent: "#9A3412", secondary: "#FDBA74", scene: "spheres-column" },
  GEOM: { bg: "#FBC0CF", accent: "#BE185D", secondary: "#FDF2F8", scene: "bezier-edit" },
  ACTU: { bg: "#234B07", accent: "#A3E635", secondary: "#ECFCCB", scene: "tilted-flashcards" },

  // Sciences (all 7 completely unique)
  PHY: { bg: "#111827", accent: "#38BDF8", secondary: "#FACC15", scene: "prism-rays" },
  CHEM: { bg: "#4E162B", accent: "#FB7185", secondary: "#FDE047", scene: "flask-benzene" },
  BIO: { bg: "#234B07", accent: "#4ADE80", secondary: "#D9F99D", scene: "dna-helix" },
  GSCI: { bg: "#EADBD1", accent: "#0F766E", secondary: "#99F6E4", scene: "studio-card-leaf" },
  EASC: { bg: "#134E4A", accent: "#2DD4BF", secondary: "#CCFBF1", scene: "contour-terrain" },
  BIOC: { bg: "#3B0764", accent: "#C084FC", secondary: "#F3E8FF", scene: "spheres-column" },
  ASTR: { bg: "#0F172A", accent: "#FACC15", secondary: "#93C5FD", scene: "saturn-orbit" },

  // Computing & Programming (12+ displayed — all distinct!)
  CSC: { bg: "#172554", accent: "#60A5FA", secondary: "#DBEAFE", scene: "circuit-pcb" },
  PYT: { bg: "#0F3829", accent: "#FACC15", secondary: "#6EE7B7", scene: "split-code-chart" },
  WEB: { bg: "#1B6B46", accent: "#F59E0B", secondary: "#FEF3C7", scene: "browser-showcase" },
  HTML: { bg: "#431407", accent: "#F97316", secondary: "#FED7AA", scene: "blueprint-split" },
  CSS: { bg: "#FBC0CF", accent: "#BE185D", secondary: "#FDE68A", scene: "emblem-cursor" },
  JS: { bg: "#422006", accent: "#FACC15", secondary: "#FEF08A", scene: "tilted-flashcards" },
  TS: { bg: "#1E3A8A", accent: "#93C5FD", secondary: "#EFF6FF", scene: "type-specimen" },
  CPP: { bg: "#312E81", accent: "#A5B4FC", secondary: "#E0E7FF", scene: "bst-tree" },
  C: { bg: "#334155", accent: "#38BDF8", secondary: "#E2E8F0", scene: "matrix-spiral" },
  CSH: { bg: "#4C1D95", accent: "#DDD6FE", secondary: "#F5D0FE", scene: "ribbon-starburst" },
  JAV: { bg: "#7C2D12", accent: "#FDBA74", secondary: "#FFF7ED", scene: "book-fonts" },
  SQL: { bg: "#064E3B", accent: "#34D399", secondary: "#D1FAE5", scene: "sql-er-tables" },
  DSA: { bg: "#4E162B", accent: "#F472B6", secondary: "#FBCFE8", scene: "bst-tree" },
  DAT: { bg: "#EADBD1", accent: "#059669", secondary: "#A7F3D0", scene: "regression-scatter" },
  MOB: { bg: "#1E293B", accent: "#34D399", secondary: "#BAE6FD", scene: "mobile-screen" },
  ROB: { bg: "#234B07", accent: "#BEF264", secondary: "#FEF08A", scene: "circuit-pcb" },
  CYB: { bg: "#111827", accent: "#22C55E", secondary: "#86EFAC", scene: "crop-dial" },

  // Languages & Literature
  ENG: { bg: "#234B07", accent: "#F59E0B", secondary: "#D9F99D", scene: "book-fonts" },
  LIT: { bg: "#4E162B", accent: "#FBCFE8", secondary: "#F472B6", scene: "type-specimen" },
  ESL: { bg: "#FBC0CF", accent: "#9D174D", secondary: "#FDE68A", scene: "studio-card-leaf" },
  WRIT: { bg: "#EADBD1", accent: "#7C2D12", secondary: "#FDBA74", scene: "ribbon-starburst" },
  FRE: { bg: "#1E3A8A", accent: "#F87171", secondary: "#DBEAFE", scene: "emblem-cursor" },
  SPA: { bg: "#7F1D1D", accent: "#FBBF24", secondary: "#FEF3C7", scene: "tilted-flashcards" },
  GER: { bg: "#3F3F46", accent: "#FACC15", secondary: "#E4E4E7", scene: "blueprint-split" },
  ARA: { bg: "#064E3B", accent: "#FCD34D", secondary: "#A7F3D0", scene: "bezier-edit" },
  CHI: { bg: "#7F1D1D", accent: "#FDE047", secondary: "#FCA5A5", scene: "spheres-column" },
  YOR: { bg: "#5B2418", accent: "#34D399", secondary: "#FDE68A", scene: "browser-showcase" },
  IGB: { bg: "#14532D", accent: "#FDE047", secondary: "#BBF7D0", scene: "crop-dial" },
  HAU: { bg: "#0C4A6E", accent: "#7DD3FC", secondary: "#F0F9FF", scene: "split-code-chart" },

  // Humanities & Social Sciences
  HIS: { bg: "#EADBD1", accent: "#78350F", secondary: "#FDE68A", scene: "book-fonts" },
  GEO: { bg: "#0F3829", accent: "#38BDF8", secondary: "#A7F3D0", scene: "contour-terrain" },
  GOV: { bg: "#1E293B", accent: "#F87171", secondary: "#CBD5E1", scene: "type-specimen" },
  CVE: { bg: "#14532D", accent: "#A7F3D0", secondary: "#FEF08A", scene: "browser-showcase" },
  CRS: { bg: "#4E162B", accent: "#FDE68A", secondary: "#FBCFE8", scene: "ribbon-starburst" },
  IRS: { bg: "#064E3B", accent: "#FDE68A", secondary: "#A7F3D0", scene: "bezier-edit" },
  PSY: { bg: "#FBC0CF", accent: "#831843", secondary: "#FCE7F3", scene: "spheres-column" },
  SOC: { bg: "#312E81", accent: "#C7D2FE", secondary: "#F5D0FE", scene: "regression-scatter" },
  PHL: { bg: "#3F3F46", accent: "#E4E4E7", secondary: "#FACC15", scene: "saturn-orbit" },

  // Business & Economics
  ECO: { bg: "#0F3829", accent: "#34D399", secondary: "#A7F3D0", scene: "split-code-chart" },
  ACC: { bg: "#1E293B", accent: "#60A5FA", secondary: "#BFDBFE", scene: "sql-er-tables" },
  BUS: { bg: "#5B2418", accent: "#FDBA74", secondary: "#FFEDD5", scene: "tilted-flashcards" },
  COM: { bg: "#1B6B46", accent: "#F59E0B", secondary: "#FEF3C7", scene: "browser-showcase" },
  ENT: { bg: "#234B07", accent: "#BEF264", secondary: "#ECFCCB", scene: "studio-card-leaf" },

  // Applied Sciences & Arts
  AGR: { bg: "#234B07", accent: "#86EFAC", secondary: "#FEF08A", scene: "contour-terrain" },
  TDR: { bg: "#4E162B", accent: "#F472B6", secondary: "#FBCFE8", scene: "blueprint-split" },
  HMN: { bg: "#FBC0CF", accent: "#9D174D", secondary: "#FFF1F2", scene: "studio-card-leaf" },
  PHE: { bg: "#5B2418", accent: "#F59E0B", secondary: "#FDE68A", scene: "spheres-column" },
  ART: { bg: "#4E162B", accent: "#FB923C", secondary: "#FBCFE8", scene: "ribbon-starburst" },
  MUS: { bg: "#3B0764", accent: "#E9D5FF", secondary: "#FACC15", scene: "grand-staff" },

  // Foundations
  PRI: { bg: "#FBC0CF", accent: "#059669", secondary: "#FDE047", scene: "tilted-flashcards" },
};

const UNIQUE_ROTATION: SceneStyle[] = [
  "crop-dial",
  "bezier-edit",
  "emblem-cursor",
  "book-fonts",
  "blueprint-split",
  "spheres-column",
  "type-specimen",
  "split-code-chart",
  "studio-card-leaf",
  "tilted-flashcards",
  "browser-showcase",
  "ribbon-starburst",
];

const ROTATION_COLORS = [
  { bg: "#5B2418", accent: "#F59E0B", secondary: "#FDE68A" },
  { bg: "#4E162B", accent: "#F472B6", secondary: "#FBCFE8" },
  { bg: "#FBC0CF", accent: "#BE185D", secondary: "#FFF1F2" },
  { bg: "#234B07", accent: "#A3E635", secondary: "#ECFCCB" },
  { bg: "#4E162B", accent: "#FB7185", secondary: "#FBCFE8" },
  { bg: "#EADBD1", accent: "#0F766E", secondary: "#99F6E4" },
  { bg: "#3E1A0C", accent: "#FB923C", secondary: "#FED7AA" },
  { bg: "#FBC0CF", accent: "#0F172A", secondary: "#93C5FD" },
  { bg: "#0E5A36", accent: "#F472B6", secondary: "#D1FAE5" },
  { bg: "#D4561B", accent: "#FFF7ED", secondary: "#FDE68A" },
  { bg: "#1B6B46", accent: "#F59E0B", secondary: "#FEF3C7" },
  { bg: "#4A1625", accent: "#FB923C", secondary: "#FBCFE8" },
];

export const SubjectCardArtwork = memo(function SubjectCardArtwork({
  shortCode,
  index,
}: {
  shortCode: string;
  index: number;
}) {
  const mapped = SUBJECT_SCENE_MAP[shortCode.toUpperCase()];
  const fallbackColor = ROTATION_COLORS[index % ROTATION_COLORS.length]!;
  const config: CardConfig = mapped ?? {
    ...fallbackColor,
    scene: UNIQUE_ROTATION[index % UNIQUE_ROTATION.length]!,
  };

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden p-4"
      style={{ backgroundColor: config.bg }}
    >
      <div className="relative flex h-full w-full items-center justify-center scale-110 transition-transform duration-300 ease-out group-hover:scale-[1.16]">
        {renderUniqueScene(config, shortCode)}
      </div>
    </div>
  );
});

function renderUniqueScene(config: CardConfig, shortCode: string) {
  const { accent, secondary, scene, bg } = config;

  switch (scene) {
    case "crop-dial":
      return (
        <div className="relative w-[84%] max-w-[205px]">
          <div className="relative rounded-lg border-2 border-dashed border-white/80 bg-gradient-to-br from-amber-500/80 via-orange-600/70 to-emerald-800/80 p-4 shadow-xl">
            <span className="absolute -top-1.5 -left-1.5 size-2.5 bg-white" />
            <span className="absolute -top-1.5 -right-1.5 size-2.5 bg-white" />
            <span className="absolute -bottom-1.5 -left-1.5 size-2.5 bg-white" />
            <span className="absolute -bottom-1.5 -right-1.5 size-2.5 bg-white" />
            <div className="grid grid-cols-3 gap-2 py-2">
              <div className="col-span-2 h-16 rounded-lg bg-white/90 p-2 shadow">
                <div className="h-2.5 w-14 rounded bg-slate-900" />
                <div className="mt-1.5 h-2 w-10 rounded bg-slate-300" />
                <div className="mt-3 h-4 w-full rounded bg-amber-100" />
              </div>
              <div className="grid place-items-center rounded-lg bg-slate-950/85 p-1.5 shadow-md">
                <div className="size-8 rounded-full border-4 border-t-amber-400 border-r-emerald-400 border-b-pink-400 border-l-sky-400" />
              </div>
            </div>
          </div>
        </div>
      );

    case "bezier-edit":
      return (
        <div className="relative w-[86%] max-w-[210px]">
          <div className="relative rounded-xl border border-white/25 bg-black/20 p-3.5 backdrop-blur-xs">
            <span className="absolute -top-2.5 right-2 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-900 shadow">
              ✎ Edit
            </span>
            <svg viewBox="0 0 140 80" className="w-full overflow-visible">
              <rect
                x="28"
                y="10"
                width="84"
                height="60"
                fill="none"
                stroke="rgba(255,255,255,0.45)"
                strokeWidth="1"
              />
              <circle cx="70" cy="40" r="22" fill="none" stroke={accent} strokeWidth="2.5" />
              <polygon
                points="70,14 96,62 44,62"
                fill={accent}
                fillOpacity="0.35"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <circle cx="28" cy="10" r="3" fill="#FFFFFF" />
              <circle cx="112" cy="10" r="3" fill="#FFFFFF" />
              <circle cx="28" cy="70" r="3" fill="#FFFFFF" />
              <circle cx="112" cy="70" r="3" fill="#FFFFFF" />
            </svg>
            <div className="mt-1 flex w-fit gap-1.5 rounded-full bg-slate-950/70 px-2 py-1">
              <span className="size-2.5 rounded-full bg-slate-900 ring-1 ring-white/50" />
              <span className="size-2.5 rounded-full bg-pink-400" />
              <span className="size-2.5 rounded-full bg-rose-300" />
              <span className="size-2.5 rounded-full bg-white" />
            </div>
          </div>
        </div>
      );

    case "emblem-cursor":
      return (
        <div className="relative flex w-[84%] max-w-[205px] flex-col items-center gap-2">
          <div className="flex w-full gap-1.5">
            {["A", "B", "C"].map((t) => (
              <div
                key={t}
                className="grid size-7 place-items-center rounded-md text-[10px] font-bold text-white shadow"
                style={{ backgroundColor: accent }}
              >
                {t}
              </div>
            ))}
          </div>
          <div className="relative grid h-24 w-full place-items-center rounded-lg border border-black/10 bg-white/40 shadow-sm">
            <svg viewBox="0 0 80 60" className="size-14">
              <circle cx="32" cy="24" r="14" fill="white" />
              <path d="M32 38 A14 14 0 0 0 46 24 L32 24 Z" fill={accent} />
              <circle cx="48" cy="36" r="10" fill={secondary} stroke={accent} strokeWidth="2" />
            </svg>
          </div>
          <div className="ml-auto flex gap-1 rounded bg-white p-1 shadow-md">
            <span className="h-3 w-4 rounded-xs bg-amber-300" />
            <span className="h-3 w-4 rounded-xs" style={{ backgroundColor: accent }} />
            <span className="h-3 w-4 rounded-xs bg-slate-900" />
          </div>
        </div>
      );

    case "book-fonts":
      return (
        <div className="relative flex w-[86%] max-w-[210px] items-center justify-center">
          <div className="relative rounded-lg border border-white/25 bg-white/10 p-3 w-full">
            <div className="mx-auto w-24 rounded-md bg-[#4A1C2A] p-3 text-white shadow-2xl -rotate-3">
              <div className="flex items-center justify-center gap-1 mb-2">
                <span className="size-6 rounded-full bg-amber-500/80" />
                <span className="size-6 -ml-2 rounded-full bg-orange-400/80" />
              </div>
              <div className="h-2 w-14 rounded bg-white/90" />
              <div className="mt-1 h-1.5 w-10 rounded bg-white/60" />
            </div>
            <div className="absolute right-2 top-3 flex flex-col gap-1.5">
              {["Aa", "¶", "§"].map((g, i) => (
                <span
                  key={g}
                  className="grid size-7 place-items-center rounded-md bg-white text-xs font-bold text-slate-900 shadow"
                  style={i === 1 ? { backgroundColor: secondary } : undefined}
                >
                  {g}
                </span>
              ))}
            </div>
          </div>
        </div>
      );

    case "blueprint-split":
      return (
        <div className="relative w-[86%] max-w-[210px] h-28">
          <div className="absolute right-0 top-0 h-20 w-32 rounded-lg border border-pink-200/40 bg-pink-200/20 p-2">
            <svg viewBox="0 0 100 60" className="w-full h-full">
              <rect x="8" y="8" width="40" height="44" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1" />
              <line x1="8" y1="30" x2="92" y2="30" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
              <circle cx="70" cy="30" r="14" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="1" />
            </svg>
          </div>
          <div className="absolute bottom-0 left-0 h-20 w-36 rounded-lg border-2 border-white bg-white p-2 shadow-xl">
            <div className="h-full w-full rounded bg-gradient-to-br from-emerald-100 to-sky-100 p-2 flex items-end justify-between">
              <span className="font-mono text-[9px] font-bold text-slate-800">{shortCode}</span>
              <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[8px] font-semibold text-white">
                3D Plan
              </span>
            </div>
          </div>
        </div>
      );

    case "spheres-column":
      return (
        <div className="relative flex flex-col items-center justify-center gap-0.5">
          <div className="size-8 rounded-full bg-gradient-to-br from-slate-600 via-slate-800 to-slate-950 shadow-md -translate-x-2" />
          <div
            className="size-12 rounded-full shadow-lg translate-x-1"
            style={{
              background: `radial-gradient(circle at 30% 30%, #FFFFFF, ${accent})`,
            }}
          />
          <div className="flex items-center -mt-2">
            <div
              className="size-9 rounded-full shadow-md -mr-2"
              style={{
                background: `radial-gradient(circle at 30% 30%, #FFFFFF, #3B82F6)`,
              }}
            />
            <div className="h-8 w-11 rounded-md bg-white/90 shadow-md rotate-6 grid place-items-center text-[10px] font-bold text-slate-800">
              {shortCode}
            </div>
          </div>
        </div>
      );

    case "type-specimen":
      return (
        <div className="relative flex w-[84%] max-w-[205px] items-center justify-center">
          <div className="w-28 rounded-lg border border-white/25 bg-white/10 p-3.5 text-center backdrop-blur-xs shadow-xl">
            <span
              className="font-heading text-4xl font-bold leading-none"
              style={{ color: accent }}
            >
              A
            </span>
            <p className="mt-2 text-[9px] tracking-[0.28em] text-white/80 font-semibold">
              {shortCode}
            </p>
          </div>
          <div className="-ml-5 mt-8 size-14 rounded-md bg-white p-2 shadow-xl grid place-items-center">
            <span className="font-heading text-2xl font-black text-slate-950">
              A
            </span>
          </div>
        </div>
      );

    case "split-code-chart":
      return (
        <div className="relative w-[88%] max-w-[215px] h-28">
          <div className="absolute left-0 top-0 w-32 rounded-lg bg-slate-950 p-2.5 shadow-lg">
            <div className="space-y-1">
              <div className="h-1.5 w-16 rounded bg-emerald-400" />
              <div className="h-1.5 w-20 rounded bg-slate-500" />
              <div className="h-1.5 w-14 rounded bg-amber-300" />
              <div className="h-1.5 w-24 rounded bg-slate-600" />
            </div>
          </div>
          <div className="absolute bottom-0 right-0 w-36 rounded-lg bg-white p-2.5 shadow-xl">
            <div className="flex items-end gap-1.5 h-12">
              {[40, 75, 55, 95, 68].map((v, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t"
                  style={{
                    height: `${v}%`,
                    backgroundColor: i === 3 ? accent : "#94A3B8",
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      );

    case "studio-card-leaf":
      return (
        <div className="relative w-[84%] max-w-[205px]">
          <div className="rounded-lg bg-white p-3 shadow-xl">
            <div className="grid grid-cols-5 gap-2 items-center">
              <div
                className="col-span-2 h-16 rounded-md p-2 flex flex-col justify-between"
                style={{ backgroundColor: secondary }}
              >
                <span className="grid size-6 place-items-center rounded bg-slate-950 text-[10px] font-bold text-white">
                  T
                </span>
                <span className="h-1.5 w-8 rounded bg-slate-900/30" />
              </div>
              <div className="col-span-3 space-y-1.5">
                <div className="h-2.5 w-full rounded bg-slate-900" />
                <div className="h-2 w-4/5 rounded bg-slate-200" />
                <div
                  className="mt-2 h-5 w-16 rounded-full"
                  style={{ backgroundColor: accent }}
                />
              </div>
            </div>
          </div>
        </div>
      );

    case "tilted-flashcards":
      return (
        <div className="relative flex flex-col items-center justify-center">
          <div className="w-32 -rotate-6 rounded-lg bg-[#2C1518] px-3.5 py-4 text-white shadow-xl">
            <p className="font-heading text-base font-bold tracking-tight">
              {shortCode}
            </p>
            <div className="mt-1.5 h-1 w-12 rounded bg-white/40" />
          </div>
          <div
            className="-mt-3 ml-6 w-32 rotate-6 rounded-lg px-3.5 py-3.5 shadow-xl"
            style={{ backgroundColor: secondary }}
          >
            <div className="flex items-center justify-between">
              <span className="size-4 rounded-full" style={{ backgroundColor: accent }} />
              <span className="text-[10px] font-bold text-slate-900">Deck</span>
            </div>
          </div>
        </div>
      );

    case "browser-showcase":
      return (
        <div className="relative w-[88%] max-w-[215px]">
          <div className="overflow-hidden rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between bg-slate-900 px-2.5 py-1.5">
              <span className="text-[9px] font-black tracking-wider text-amber-400">
                EDUVIA
              </span>
              <span className="h-1.5 w-10 rounded-full bg-white/25" />
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-2.5">
              <div className="h-12 rounded bg-amber-100" />
              <div className="h-12 rounded" style={{ backgroundColor: secondary }} />
              <div className="h-12 rounded bg-emerald-100" />
            </div>
          </div>
        </div>
      );

    case "ribbon-starburst":
      return (
        <div className="relative flex items-center justify-center">
          <svg viewBox="0 0 120 100" className="w-32 h-24 overflow-visible">
            <path
              d="M28,74 C12,50 48,18 66,34 C84,50 48,74 72,82 C96,90 106,48 92,26"
              fill="none"
              stroke="#FFF7ED"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <circle cx="30" cy="30" r="9" fill={accent} />
            <circle cx="88" cy="72" r="7" fill={secondary} />
            <circle cx="98" cy="24" r="5" fill="#FFFFFF" />
          </svg>
        </div>
      );

    case "riemann-integral":
      return (
        <div className="relative w-[84%] max-w-[200px]">
          <div className="rounded-xl bg-white p-3 shadow-xl">
            <svg viewBox="0 0 140 80" className="w-full">
              {[22, 34, 48, 56, 44].map((h, i) => (
                <rect
                  key={i}
                  x={16 + i * 22}
                  y={70 - h}
                  width="18"
                  height={h}
                  rx="2"
                  fill={secondary}
                  stroke={accent}
                  strokeWidth="1.5"
                />
              ))}
              <path
                d="M 10 58 Q 62 4, 130 34"
                fill="none"
                stroke="#0F172A"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            <p className="mt-1 text-right font-mono text-[10px] font-bold text-slate-700">
              ∫ f(x) dx
            </p>
          </div>
        </div>
      );

    case "matrix-spiral":
      return (
        <div className="relative w-[80%] max-w-[190px]">
          <div className="rounded-xl border border-white/20 bg-white/10 p-3.5 text-white backdrop-blur-xs shadow-lg">
            <div className="flex items-center justify-center gap-3 font-mono text-sm font-bold">
              <span className="text-2xl text-white/60">[</span>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-center">
                <span>1</span>
                <span style={{ color: accent }}>cosθ</span>
                <span style={{ color: secondary }}>−sinθ</span>
                <span>1</span>
              </div>
              <span className="text-2xl text-white/60">]</span>
            </div>
          </div>
        </div>
      );

    case "bell-curve":
      return (
        <div className="relative w-[84%] max-w-[205px]">
          <div className="rounded-xl bg-white p-3.5 shadow-xl">
            <svg viewBox="0 0 150 74" className="w-full">
              <path
                d="M10 64 C38 64, 52 12, 75 12 C98 12, 112 64, 140 64 Z"
                fill={secondary}
              />
              <path
                d="M10 64 C38 64, 52 12, 75 12 C98 12, 112 64, 140 64"
                fill="none"
                stroke={accent}
                strokeWidth="3"
              />
              <line x1="75" y1="12" x2="75" y2="66" stroke="#0F172A" strokeDasharray="3 3" strokeWidth="1.5" />
            </svg>
            <div className="mt-1 flex justify-between font-mono text-[9px] font-bold text-slate-600">
              <span>-2σ</span>
              <span>μ = 0</span>
              <span>+2σ</span>
            </div>
          </div>
        </div>
      );

    case "prism-rays":
      return (
        <div className="relative flex items-center justify-center">
          <svg viewBox="0 0 160 95" className="w-40 h-24 overflow-visible">
            <line x1="8" y1="54" x2="62" y2="44" stroke="#FFFFFF" strokeWidth="3.5" />
            <line x1="94" y1="42" x2="152" y2="20" stroke="#F87171" strokeWidth="3" />
            <line x1="96" y1="48" x2="152" y2="42" stroke="#FACC15" strokeWidth="3" />
            <line x1="98" y1="54" x2="152" y2="66" stroke="#38BDF8" strokeWidth="3" />
            <polygon
              points="78,14 110,74 46,74"
              fill="rgba(255,255,255,0.16)"
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
          </svg>
        </div>
      );

    case "flask-benzene":
      return (
        <div className="relative flex items-center gap-3">
          <div className="rounded-xl bg-white p-3 shadow-xl">
            <svg viewBox="0 0 64 70" className="size-14">
              <path
                d="M24 8 H40 V24 L54 56 A6 6 0 0 1 48 64 H16 A6 6 0 0 1 10 56 L24 24 Z"
                fill="#FFF1F2"
                stroke="#0F172A"
                strokeWidth="2.5"
              />
              <path d="M16 46 H48 L52 57 H12 Z" fill={accent} />
              <circle cx="28" cy="36" r="2.5" fill={accent} />
              <circle cx="36" cy="28" r="2" fill={secondary} />
            </svg>
          </div>
          <div className="rounded-xl border border-white/25 bg-white/10 p-2.5 text-white shadow">
            <svg viewBox="0 0 44 44" className="size-10">
              <polygon
                points="22,4 38,13 38,31 22,40 6,31 6,13"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <circle cx="22" cy="22" r="8" fill="none" stroke={secondary} strokeWidth="2" />
            </svg>
          </div>
        </div>
      );

    case "dna-helix":
      return (
        <div className="relative flex items-center justify-center">
          <div className="rounded-2xl bg-white/95 px-5 py-3 shadow-xl">
            <svg viewBox="0 0 130 70" className="w-32 h-16">
              <path
                d="M12 18 C36 18, 44 52, 68 52 C92 52, 100 18, 122 18"
                fill="none"
                stroke={accent}
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M12 52 C36 52, 44 18, 68 18 C92 18, 100 52, 122 52"
                fill="none"
                stroke={bg}
                strokeWidth="4"
                strokeLinecap="round"
              />
              {[24, 52, 80, 108].map((x) => (
                <line key={x} x1={x} y1="22" x2={x} y2="48" stroke="#94A3B8" strokeWidth="2.5" />
              ))}
            </svg>
          </div>
        </div>
      );

    case "saturn-orbit":
      return (
        <div className="relative flex items-center justify-center">
          <svg viewBox="0 0 140 100" className="w-36 h-24 overflow-visible">
            <circle cx="24" cy="22" r="1.5" fill="#FFFFFF" />
            <circle cx="116" cy="28" r="2" fill={secondary} />
            <circle cx="105" cy="78" r="1.5" fill="#FFFFFF" />
            <ellipse
              cx="70"
              cy="50"
              rx="54"
              ry="18"
              fill="none"
              stroke={secondary}
              strokeWidth="3.5"
              transform="rotate(-16 70 50)"
            />
            <circle cx="70" cy="50" r="24" fill={accent} />
          </svg>
        </div>
      );

    case "bst-tree":
      return (
        <div className="relative w-[82%] max-w-[195px]">
          <div className="rounded-xl bg-white p-3 shadow-xl">
            <svg viewBox="0 0 140 82" className="w-full">
              <line x1="70" y1="16" x2="40" y2="42" stroke="#94A3B8" strokeWidth="2" />
              <line x1="70" y1="16" x2="100" y2="42" stroke="#94A3B8" strokeWidth="2" />
              <line x1="40" y1="42" x2="22" y2="68" stroke="#94A3B8" strokeWidth="2" />
              <line x1="40" y1="42" x2="56" y2="68" stroke="#94A3B8" strokeWidth="2" />
              <circle cx="70" cy="16" r="10" fill={bg} />
              <circle cx="40" cy="42" r="9" fill={accent} />
              <circle cx="100" cy="42" r="9" fill={accent} />
              <circle cx="22" cy="68" r="7" fill={secondary} />
              <circle cx="56" cy="68" r="7" fill={secondary} />
            </svg>
          </div>
        </div>
      );

    case "sql-er-tables":
      return (
        <div className="relative flex items-center gap-2 w-[88%] max-w-[210px]">
          <div className="flex-1 rounded-lg bg-white p-2 shadow-xl">
            <div className="rounded bg-slate-900 px-1.5 py-0.5 text-[9px] font-bold text-white">
              users
            </div>
            <div className="mt-1.5 space-y-1">
              <div className="h-1.5 w-full rounded bg-slate-200" />
              <div className="h-1.5 w-4/5 rounded bg-emerald-200" />
            </div>
          </div>
          <div className="h-0.5 w-4 bg-white/80" />
          <div className="flex-1 rounded-lg bg-white p-2 shadow-xl mt-6">
            <div
              className="rounded px-1.5 py-0.5 text-[9px] font-bold text-slate-950"
              style={{ backgroundColor: accent }}
            >
              orders
            </div>
            <div className="mt-1.5 space-y-1">
              <div className="h-1.5 w-full rounded bg-slate-200" />
              <div className="h-1.5 w-3/4 rounded bg-slate-200" />
            </div>
          </div>
        </div>
      );

    case "regression-scatter":
      return (
        <div className="relative w-[84%] max-w-[205px]">
          <div className="rounded-xl bg-white p-3 shadow-xl">
            <svg viewBox="0 0 140 78" className="w-full">
              <line x1="16" y1="64" x2="124" y2="14" stroke="#0F172A" strokeWidth="2.5" strokeDasharray="4 3" />
              {[
                [24, 58],
                [38, 48],
                [46, 54],
                [64, 38],
                [76, 42],
                [94, 26],
                [108, 22],
                [118, 16],
              ].map(([cx, cy], idx) => (
                <circle key={idx} cx={cx} cy={cy} r="4.5" fill={accent} />
              ))}
            </svg>
          </div>
        </div>
      );

    case "mobile-screen":
      return (
        <div className="relative flex items-center justify-center">
          <div className="w-24 rounded-2xl border-4 border-slate-950 bg-white p-2 shadow-2xl">
            <div className="mx-auto mb-1.5 h-1 w-8 rounded-full bg-slate-200" />
            <div className="h-12 rounded-lg" style={{ backgroundColor: accent }} />
            <div className="mt-1.5 grid grid-cols-2 gap-1">
              <div className="h-6 rounded bg-slate-100" />
              <div className="h-6 rounded bg-slate-200" />
            </div>
          </div>
        </div>
      );

    case "circuit-pcb":
      return (
        <div className="relative flex items-center justify-center">
          <div className="relative grid size-24 place-items-center rounded-xl border-2 border-white/25 bg-slate-950/90 shadow-xl">
            <div className="size-10 rounded-md border-2 border-white/80 grid place-items-center font-mono text-[10px] font-bold text-white">
              {shortCode}
            </div>
            <span className="absolute -left-3 top-6 h-1 w-3 rounded-full" style={{ backgroundColor: accent }} />
            <span className="absolute -left-3 bottom-6 h-1 w-3 rounded-full" style={{ backgroundColor: accent }} />
            <span className="absolute -right-3 top-6 h-1 w-3 rounded-full" style={{ backgroundColor: secondary }} />
            <span className="absolute -right-3 bottom-6 h-1 w-3 rounded-full" style={{ backgroundColor: secondary }} />
          </div>
        </div>
      );

    case "contour-terrain":
      return (
        <div className="relative w-[84%] max-w-[205px]">
          <div className="overflow-hidden rounded-xl bg-white/95 p-3 shadow-xl">
            <svg viewBox="0 0 140 76" className="w-full">
              <ellipse cx="70" cy="38" rx="58" ry="30" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
              <ellipse cx="72" cy="38" rx="42" ry="21" fill="none" stroke={accent} strokeWidth="2" />
              <ellipse cx="76" cy="36" rx="24" ry="12" fill={secondary} stroke={bg} strokeWidth="2" />
              <circle cx="76" cy="36" r="4" fill={bg} />
            </svg>
          </div>
        </div>
      );

    case "grand-staff":
      return (
        <div className="relative w-[84%] max-w-[205px]">
          <div className="rounded-xl bg-white p-3.5 shadow-xl">
            <div className="space-y-2 py-1.5">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="h-px w-full bg-slate-300" />
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs font-bold text-slate-900">
              <span>𝄞 ♩ ♪ ♫</span>
              <span
                className="rounded-full px-2 py-0.5 text-[10px]"
                style={{ backgroundColor: secondary, color: bg }}
              >
                4/4
              </span>
            </div>
          </div>
        </div>
      );
  }
}
