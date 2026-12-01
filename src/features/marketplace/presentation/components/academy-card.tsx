import { Briefcase, Heart, Star, Video } from "lucide-react";
import { Link } from "react-router-dom";
import catCodingImg from "@/assets/marketplace/cat-coding.jpg";
import catExamprepImg from "@/assets/marketplace/cat-examprep.jpg";
import catLanguagesImg from "@/assets/marketplace/cat-languages.jpg";
import catStemImg from "@/assets/marketplace/cat-stem.jpg";
import heroLearningImg from "@/assets/marketplace/hero-learning.jpg";
import { academyDetailRoute } from "@/shared/constant/routes.constants";
import type { MarketplaceOrganization } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";

const SUBJECT_COVERS: Array<{ keywords: string[]; image: string }> = [
  {
    keywords: [
      "math",
      "algebra",
      "calculus",
      "geometry",
      "physics",
      "chem",
      "bio",
      "science",
    ],
    image: catStemImg,
  },
  {
    keywords: [
      "english",
      "lit",
      "writing",
      "reading",
      "french",
      "history",
      "humanities",
    ],
    image: catLanguagesImg,
  },
  {
    keywords: [
      "code",
      "coding",
      "python",
      "web",
      "robot",
      "computer",
      "tech",
      "javascript",
    ],
    image: catCodingImg,
  },
  {
    keywords: ["economics", "accounting", "business", "commerce", "finance"],
    image: catExamprepImg,
  },
];

export function resolveAcademyCover(
  organization: Pick<
    MarketplaceOrganization,
    "coverImageUrl" | "name" | "description" | "subjects"
  >,
): string {
  if (organization.coverImageUrl) {
    return organization.coverImageUrl;
  }

  const haystack = [
    organization.name,
    organization.description ?? "",
    ...organization.subjects.map((s) => s.name),
  ]
    .join(" ")
    .toLowerCase();

  for (const entry of SUBJECT_COVERS) {
    if (entry.keywords.some((kw) => haystack.includes(kw))) {
      return entry.image;
    }
  }
  return heroLearningImg;
}

interface AcademyCardProps {
  organization: MarketplaceOrganization;
  ctaMode?: "parent" | "teacher" | "auto";
}

export function AcademyCard({
  organization,
  ctaMode = "auto",
}: AcademyCardProps) {
  const slugOrId = organization.slug || organization.id;
  const coverSrc = resolveAcademyCover(organization);
  const priceLabel = organization.startingPrice
    ? `From ${organization.startingPrice.currency} ${organization.startingPrice.amount.toLocaleString()}`
    : null;

  const summaryLine =
    organization.description?.trim() ||
    (organization.subjects.length > 0
      ? `Live tutoring across ${organization.subjects
          .slice(0, 3)
          .map((s) => s.name)
          .join(", ")}`
      : "Live interactive classrooms, weekly assignments, and parent progress reports.");

  return (
    <Link
      to={academyDetailRoute(slugOrId)}
      className="group flex flex-col focus:outline-none"
    >
      {/* Fiverr-style clean 16:10 Rounded Showcase Image */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-muted ring-1 ring-border">
        <img
          src={coverSrc}
          alt={organization.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span
          aria-hidden="true"
          className="absolute right-2.5 top-2.5 grid size-7 place-items-center rounded-full bg-black/35 text-white/90 backdrop-blur-xs"
        >
          <Heart className="size-3.5" />
        </span>
      </div>

      {/* Compact Identity & Summary Metadata */}
      <div className="mt-3 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {organization.logoUrl ? (
              <img
                src={organization.logoUrl}
                alt={`${organization.name} logo`}
                className="size-6 shrink-0 rounded-full border border-border object-cover bg-background"
              />
            ) : (
              <div className="grid size-6 shrink-0 place-items-center rounded-full bg-emerald-700 text-[11px] font-bold text-white">
                {organization.name.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="truncate text-sm font-bold text-foreground">
              {organization.name}
            </span>
          </div>

          {organization.acceptingTeachers && ctaMode !== "parent" ? (
            <Badge
              variant="secondary"
              className="h-5 shrink-0 rounded bg-emerald-950 px-1.5 text-[10px] font-semibold text-white"
            >
              Hiring
            </Badge>
          ) : (
            <span className="shrink-0 text-xs font-medium text-muted-foreground">
              {organization.country}
            </span>
          )}
        </div>

        <p className="text-sm leading-snug text-foreground/90 line-clamp-2 group-hover:underline">
          {summaryLine}
        </p>

        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Star className="size-3.5 fill-foreground text-foreground" />
          <span className="font-bold text-foreground">Verified</span>
          <span className="text-muted-foreground">
            ({organization.studentCount}{" "}
            {organization.studentCount === 1 ? "student" : "students"})
          </span>
        </div>

        <p className="pt-0.5 text-sm font-bold text-foreground">
          {priceLabel ?? "Custom tuition plans"}
          {organization.startingPrice && (
            <span className="text-xs font-normal text-muted-foreground">
              {" "}
              / {organization.startingPrice.billingInterval}
            </span>
          )}
        </p>

        <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          {organization.acceptingTeachers ? (
            <>
              <Briefcase className="size-3.5 text-muted-foreground" />
              <span>
                {organization.teacherCount} tutors · Open to teacher applications
              </span>
            </>
          ) : (
            <>
              <Video className="size-3.5 text-muted-foreground" />
              <span>Live interactive video lessons</span>
            </>
          )}
        </p>
      </div>
    </Link>
  );
}
