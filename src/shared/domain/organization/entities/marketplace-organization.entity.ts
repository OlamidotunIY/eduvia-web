import type {
  MarketplaceOrganizationDetailDto,
  MarketplaceOrganizationDto,
  MarketplacePlanSummaryDto,
  MarketplaceStartingPriceDto,
  MarketplaceSubjectDto,
} from '@/shared/api/generated';

export type MarketplaceSubjectItem = MarketplaceSubjectDto;
export type MarketplaceStartingPrice = MarketplaceStartingPriceDto;
export type MarketplacePlanSummary = MarketplacePlanSummaryDto;

export interface MarketplaceFaqItem {
  question: string;
  answer: string;
}

export interface MarketplaceTeacherAccomplishment {
  title: string;
  issuer?: string | null;
  year?: string | null;
}

export interface MarketplaceTeacherCareerStats {
  completedLessonsCount: number;
  teachingHours: number;
  studentsTaughtCount: number;
  academiesCount: number;
  reportsSubmittedCount: number;
  averageRating: number | null;
}

export interface MarketplaceTeacherAffiliatedAcademy {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  country: string;
  role: string;
}

export interface MarketplaceTeacherProfile {
  userId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatarUrl: string | null;
  headline: string | null;
  bio: string | null;
  qualification: string;
  yearOfExperience: number;
  subjects: string[];
  accomplishments: MarketplaceTeacherAccomplishment[];
  careerStats: MarketplaceTeacherCareerStats;
  affiliations: MarketplaceTeacherAffiliatedAcademy[];
  memberSince: string;
}

export class MarketplaceOrganization {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly description: string | null;
  readonly logoUrl: string | null;
  readonly coverImageUrl: string | null;
  readonly websiteUrl: string | null;
  readonly country: string;
  readonly timezone: string;
  readonly acceptingTeachers: boolean;
  readonly acceptingTeachersFor: string[];
  readonly subjects: MarketplaceSubjectItem[];
  readonly teacherCount: number;
  readonly studentCount: number;
  readonly activePlansCount: number;
  readonly startingPrice: MarketplaceStartingPrice | null;

  constructor(props: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    logoUrl: string | null;
    coverImageUrl?: string | null;
    websiteUrl: string | null;
    country: string;
    timezone: string;
    acceptingTeachers: boolean;
    acceptingTeachersFor?: string[];
    subjects?: MarketplaceSubjectItem[];
    teacherCount?: number;
    studentCount?: number;
    activePlansCount?: number;
    startingPrice?: MarketplaceStartingPrice | null;
  }) {
    this.id = props.id;
    this.name = props.name;
    this.slug = props.slug;
    this.description = props.description;
    this.logoUrl = props.logoUrl;
    this.coverImageUrl = props.coverImageUrl ?? null;
    this.websiteUrl = props.websiteUrl;
    this.country = props.country;
    this.timezone = props.timezone;
    this.acceptingTeachers = props.acceptingTeachers;
    this.acceptingTeachersFor = props.acceptingTeachersFor ?? [];
    this.subjects = props.subjects ?? [];
    this.teacherCount = props.teacherCount ?? 0;
    this.studentCount = props.studentCount ?? 0;
    this.activePlansCount = props.activePlansCount ?? 0;
    this.startingPrice = props.startingPrice ?? null;
  }

  static fromDto(
    dto: MarketplaceOrganizationDto & { coverImageUrl?: string | null },
  ): MarketplaceOrganization {
    return new MarketplaceOrganization({
      id: dto.id,
      name: dto.name,
      slug: dto.slug,
      description: dto.description ?? null,
      logoUrl: dto.logoUrl ?? null,
      coverImageUrl: dto.coverImageUrl ?? null,
      websiteUrl: dto.websiteUrl ?? null,
      country: dto.country,
      timezone: dto.timezone,
      acceptingTeachers: dto.acceptingTeachers,
      acceptingTeachersFor: dto.acceptingTeachersFor ?? [],
      subjects: dto.subjects ?? [],
      teacherCount: dto.teacherCount ?? 0,
      studentCount: dto.studentCount ?? 0,
      activePlansCount: dto.activePlansCount ?? 0,
      startingPrice: dto.startingPrice ?? null,
    });
  }

  isAvailable(): boolean {
    return this.acceptingTeachers;
  }

  isHiring(): boolean {
    return this.acceptingTeachers;
  }

  hasTuitionPlans(): boolean {
    return this.activePlansCount > 0 && this.startingPrice !== null;
  }

  formattedStartingPrice(): string | null {
    if (!this.startingPrice) return null;
    return `${this.startingPrice.currency} ${this.startingPrice.amount.toLocaleString()} / ${this.startingPrice.billingInterval}`;
  }
}

export class MarketplaceOrganizationDetail {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly description: string | null;
  readonly logoUrl: string | null;
  readonly coverImageUrl: string | null;
  readonly marketplaceFaqs: MarketplaceFaqItem[];
  readonly websiteUrl: string | null;
  readonly country: string;
  readonly timezone: string;
  readonly status: string;
  readonly marketplaceListed: boolean;
  readonly acceptingTeachers: boolean;
  readonly acceptingTeachersFor: string[];
  readonly subjects: MarketplaceSubjectItem[];
  readonly plans: MarketplacePlanSummary[];
  readonly teacherCount: number;
  readonly studentCount: number;
  readonly activeClassroomCount: number;
  readonly founder: MarketplaceTeacherProfile | null;
  readonly teachers: MarketplaceTeacherProfile[];

  constructor(
    props: MarketplaceOrganizationDetailDto & {
      coverImageUrl?: string | null;
      marketplaceFaqs?: MarketplaceFaqItem[];
      founder?: MarketplaceTeacherProfile | null;
      teachers?: MarketplaceTeacherProfile[];
    },
  ) {
    this.id = props.id;
    this.name = props.name;
    this.slug = props.slug;
    this.description = props.description ?? null;
    this.logoUrl = props.logoUrl ?? null;
    this.coverImageUrl = props.coverImageUrl ?? null;
    this.marketplaceFaqs = Array.isArray(props.marketplaceFaqs)
      ? props.marketplaceFaqs
      : [];
    this.websiteUrl = props.websiteUrl ?? null;
    this.country = props.country;
    this.timezone = props.timezone;
    this.status = props.status;
    this.marketplaceListed = props.marketplaceListed;
    this.acceptingTeachers = props.acceptingTeachers;
    this.acceptingTeachersFor = props.acceptingTeachersFor ?? [];
    this.subjects = props.subjects ?? [];
    this.plans = props.plans ?? [];
    this.teacherCount = props.teacherCount ?? 0;
    this.studentCount = props.studentCount ?? 0;
    this.activeClassroomCount = props.activeClassroomCount ?? 0;
    this.founder = props.founder ?? null;
    this.teachers = Array.isArray(props.teachers) ? props.teachers : [];
  }

  static fromDto(dto: MarketplaceOrganizationDetailDto): MarketplaceOrganizationDetail {
    return new MarketplaceOrganizationDetail(dto);
  }

  lowestPlan(): MarketplacePlanSummary | null {
    if (this.plans.length === 0) return null;
    return [...this.plans].sort((a, b) => a.priceAmount - b.priceAmount)[0] ?? null;
  }

  toMarketplaceOrganization(): MarketplaceOrganization {
    const lowest = this.lowestPlan();
    return new MarketplaceOrganization({
      id: this.id,
      name: this.name,
      slug: this.slug,
      description: this.description,
      logoUrl: this.logoUrl,
      coverImageUrl: this.coverImageUrl,
      websiteUrl: this.websiteUrl,
      country: this.country,
      timezone: this.timezone,
      acceptingTeachers: this.acceptingTeachers,
      acceptingTeachersFor: this.acceptingTeachersFor,
      subjects: this.subjects,
      teacherCount: this.teacherCount,
      studentCount: this.studentCount,
      activePlansCount: this.plans.length,
      startingPrice: lowest
        ? {
            amount: lowest.priceAmount,
            currency: lowest.currency,
            billingInterval: lowest.billingInterval,
            lessonsPerInterval: lowest.lessonsPerInterval,
          }
        : null,
    });
  }
}
