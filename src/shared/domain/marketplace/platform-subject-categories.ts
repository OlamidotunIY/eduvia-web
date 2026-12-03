import type { PlatformSubjectTaxonomyItem } from "@/features/curriculum";

export function toCategorySlug(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export interface PlatformSubjectCategoryGroup {
  category: string;
  subjects: PlatformSubjectTaxonomyItem[];
}

export interface MegaMenuColumnGroup {
  title: string;
  items: Array<{
    label: string;
    subjectName: string;
    subjectSlug: string;
    categorySlug: string;
    query?: string;
    badge?: string;
  }>;
}

/**
 * Curated thematic sub-groups per PlatformSubject category so the header mega-menu
 * displays crisp Fiverr-style categorized columns immediately from live DB subjects,
 * and seamlessly incorporates Phase 2 subject topics once populated.
 */
const THEMATIC_SUBGROUPS_BY_CATEGORY: Record<
  string,
  Array<{ title: string; codes: string[] }>
> = {
  "Computing & Programming": [
    {
      title: "Web & UI Engineering",
      codes: ["WEB", "HTML", "CSS", "JS", "TS"],
    },
    {
      title: "Core Languages & Systems",
      codes: ["PYT", "JAV", "CPP", "C", "CSH"],
    },
    {
      title: "Data, AI & CS Theory",
      codes: ["CSC", "DAT", "SQL", "DSA"],
    },
    {
      title: "Mobile, Robotics & Security",
      codes: ["MOB", "ROB", "CYB"],
    },
  ],
  "Mathematics & Quantitative": [
    {
      title: "Core Mathematics",
      codes: ["MAT", "GEOM", "AMAT"],
    },
    {
      title: "Calculus & Linear Algebra",
      codes: ["CALC", "ALGE"],
    },
    {
      title: "Statistics & Applied Math",
      codes: ["STAT", "ACTU"],
    },
  ],
  Sciences: [
    {
      title: "Core Laboratory Sciences",
      codes: ["PHY", "CHEM", "BIO"],
    },
    {
      title: "Life & Molecular Sciences",
      codes: ["BIOC", "GSCI"],
    },
    {
      title: "Earth & Space Sciences",
      codes: ["EASC", "ASTR"],
    },
  ],
  "Languages & Literature": [
    {
      title: "English & Writing",
      codes: ["ENG", "LIT", "WRIT", "ESL"],
    },
    {
      title: "World Languages",
      codes: ["FRE", "SPA", "GER", "ARA", "CHI"],
    },
    {
      title: "Regional Languages",
      codes: ["YOR", "IGB", "HAU"],
    },
  ],
  "Humanities & Social Sciences": [
    {
      title: "History, Politics & Civics",
      codes: ["HIS", "GEO", "GOV", "CVE"],
    },
    {
      title: "Social & Behavioral Sciences",
      codes: ["PSY", "SOC", "PHL"],
    },
    {
      title: "Religious Studies",
      codes: ["CRS", "IRS"],
    },
  ],
  "Business & Economics": [
    {
      title: "Economics & Accounting",
      codes: ["ECO", "ACC", "ENT"],
    },
    {
      title: "Business & Commerce",
      codes: ["BUS", "COM"],
    },
  ],
  "Applied Sciences & Arts": [
    {
      title: "Applied & Vocational",
      codes: ["AGR", "TDR", "HMN", "PHE"],
    },
    {
      title: "Visual & Performing Arts",
      codes: ["ART", "MUS"],
    },
  ],
};

export const FALLBACK_PLATFORM_SUBJECTS: PlatformSubjectTaxonomyItem[] = [
  {
    id: "fallback-mat",
    name: "Mathematics",
    shortCode: "MAT",
    slug: "mathematics",
    category: "Mathematics & Quantitative",
    description:
      "Number systems, algebra, geometry, trigonometry, probability, and calculus.",
    displayOrder: 10,
    featured: true,
    topics: [],
  },
  {
    id: "fallback-stat",
    name: "Statistics & Probability",
    shortCode: "STAT",
    slug: "statistics-and-probability",
    category: "Mathematics & Quantitative",
    description: "Distributions, inference, hypothesis testing, and regression.",
    displayOrder: 30,
    featured: false,
    topics: [],
  },
  {
    id: "fallback-calc",
    name: "Calculus & Mathematical Analysis",
    shortCode: "CALC",
    slug: "calculus",
    category: "Mathematics & Quantitative",
    description: "Limits, derivatives, integrals, and differential equations.",
    displayOrder: 40,
    featured: false,
    topics: [],
  },
  {
    id: "fallback-phy",
    name: "Physics",
    shortCode: "PHY",
    slug: "physics",
    category: "Sciences",
    description: "Mechanics, waves, optics, electricity, and modern physics.",
    displayOrder: 110,
    featured: true,
    topics: [],
  },
  {
    id: "fallback-chem",
    name: "Chemistry",
    shortCode: "CHEM",
    slug: "chemistry",
    category: "Sciences",
    description: "Atomic structure, bonding, kinetics, and organic chemistry.",
    displayOrder: 120,
    featured: true,
    topics: [],
  },
  {
    id: "fallback-bio",
    name: "Biology",
    shortCode: "BIO",
    slug: "biology",
    category: "Sciences",
    description: "Cell biology, genetics, physiology, and ecology.",
    displayOrder: 130,
    featured: true,
    topics: [],
  },
  {
    id: "fallback-pyt",
    name: "Python Programming",
    shortCode: "PYT",
    slug: "python-programming",
    category: "Computing & Programming",
    description: "Syntax, data structures, OOP, scripting, and problem solving.",
    displayOrder: 220,
    featured: true,
    topics: [],
  },
  {
    id: "fallback-web",
    name: "Web Development",
    shortCode: "WEB",
    slug: "web-development",
    category: "Computing & Programming",
    description: "Semantic markup, responsive layouts, DOM, APIs, and apps.",
    displayOrder: 230,
    featured: true,
    topics: [],
  },
  {
    id: "fallback-eng",
    name: "English Language",
    shortCode: "ENG",
    slug: "english-language",
    category: "Languages & Literature",
    description: "Comprehension, grammar, essays, and oral fluency.",
    displayOrder: 410,
    featured: true,
    topics: [],
  },
  {
    id: "fallback-eco",
    name: "Economics",
    shortCode: "ECO",
    slug: "economics",
    category: "Business & Economics",
    description: "Microeconomics, macroeconomics, markets, and policy.",
    displayOrder: 710,
    featured: true,
    topics: [],
  },
];

export function groupPlatformSubjectsByCategory(
  subjects: PlatformSubjectTaxonomyItem[] | undefined,
): PlatformSubjectCategoryGroup[] {
  const source =
    subjects && subjects.length > 0 ? subjects : FALLBACK_PLATFORM_SUBJECTS;

  const map = new Map<string, PlatformSubjectTaxonomyItem[]>();

  const sorted = [...source].sort((a, b) => {
    if (a.displayOrder !== b.displayOrder) {
      return a.displayOrder - b.displayOrder;
    }
    return a.name.localeCompare(b.name);
  });

  for (const subject of sorted) {
    const list = map.get(subject.category) ?? [];
    list.push(subject);
    map.set(subject.category, list);
  }

  return Array.from(map.entries()).map(([category, list]) => ({
    category,
    subjects: [...list].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.displayOrder !== b.displayOrder) {
        return a.displayOrder - b.displayOrder;
      }
      return a.name.localeCompare(b.name);
    }),
  }));
}

export function buildCategoryMegaGroups(
  category: string,
  subjects: PlatformSubjectTaxonomyItem[],
): MegaMenuColumnGroup[] {
  const categorySlug = toCategorySlug(category);
  const subjectsWithTopics = subjects.filter((s) => s.topics.length > 0);
  if (subjectsWithTopics.length >= 2) {
    return subjects.map((subject) => {
      const subjectSlug = subject.slug ?? toCategorySlug(subject.name);
      return {
        title: subject.name,
        items:
          subject.topics.length > 0
            ? subject.topics.map((topic) => ({
                label: topic.name,
                subjectName: subject.name,
                subjectSlug,
                categorySlug,
                query: topic.name,
              }))
            : [
                {
                  label: `Explore ${subject.name}`,
                  subjectName: subject.name,
                  subjectSlug,
                  categorySlug,
                },
              ],
      };
    });
  }

  const blueprint = THEMATIC_SUBGROUPS_BY_CATEGORY[category];
  if (!blueprint) {
    return [
      {
        title: category,
        items: subjects.map((subject) => ({
          label: subject.name,
          subjectName: subject.name,
          subjectSlug: subject.slug ?? toCategorySlug(subject.name),
          categorySlug,
          badge: subject.featured ? "Popular" : undefined,
        })),
      },
    ];
  }

  const byCode = new Map(subjects.map((s) => [s.shortCode, s]));
  const usedIds = new Set<string>();
  const groups: MegaMenuColumnGroup[] = [];

  for (const cluster of blueprint) {
    const matched = cluster.codes
      .map((code) => byCode.get(code))
      .filter((s): s is PlatformSubjectTaxonomyItem => Boolean(s));

    if (matched.length === 0) continue;

    for (const item of matched) {
      usedIds.add(item.id);
    }

    groups.push({
      title: cluster.title,
      items: matched.flatMap((subject) => {
        const subjectSlug = subject.slug ?? toCategorySlug(subject.name);
        return subject.topics.length > 0
          ? [
              {
                label: subject.name,
                subjectName: subject.name,
                subjectSlug,
                categorySlug,
                badge: subject.featured ? "Popular" : undefined,
              },
              ...subject.topics.slice(0, 4).map((topic) => ({
                label: `${subject.name}: ${topic.name}`,
                subjectName: subject.name,
                subjectSlug,
                categorySlug,
                query: topic.name,
              })),
            ]
          : [
              {
                label: subject.name,
                subjectName: subject.name,
                subjectSlug,
                categorySlug,
                badge: subject.featured ? "Popular" : undefined,
              },
            ];
      }),
    });
  }

  const remaining = subjects.filter((s) => !usedIds.has(s.id));
  if (remaining.length > 0) {
    groups.push({
      title: `More in ${category}`,
      items: remaining.map((subject) => ({
        label: subject.name,
        subjectName: subject.name,
        subjectSlug: subject.slug ?? toCategorySlug(subject.name),
        categorySlug,
      })),
    });
  }

  return groups;
}

export function resolveCategoryAndSubjectFromSlugs(
  subjects: PlatformSubjectTaxonomyItem[] | undefined,
  categorySlug?: string,
  subjectSlug?: string,
): {
  categoryGroup: PlatformSubjectCategoryGroup | null;
  subject: PlatformSubjectTaxonomyItem | null;
} {
  const groups = groupPlatformSubjectsByCategory(subjects);
  const categoryGroup = categorySlug
    ? (groups.find((g) => toCategorySlug(g.category) === categorySlug) ?? null)
    : null;

  if (!subjectSlug) {
    return { categoryGroup, subject: null };
  }

  const pool = categoryGroup
    ? categoryGroup.subjects
    : groups.flatMap((g) => g.subjects);

  const subject =
    pool.find(
      (s) =>
        (s.slug ?? toCategorySlug(s.name)) === subjectSlug ||
        toCategorySlug(s.name) === subjectSlug,
    ) ?? null;

  return {
    categoryGroup:
      categoryGroup ??
      (subject
        ? (groups.find((g) => g.category === subject.category) ?? null)
        : null),
    subject,
  };
}
