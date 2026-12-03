import catCodingImg from "@/assets/marketplace/cat-coding.jpg";
import catExamprepImg from "@/assets/marketplace/cat-examprep.jpg";
import catLanguagesImg from "@/assets/marketplace/cat-languages.jpg";
import catStemImg from "@/assets/marketplace/cat-stem.jpg";
import heroLearningImg from "@/assets/marketplace/hero-learning.jpg";
import type { MarketplaceOrganization } from "@/shared/domain";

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
