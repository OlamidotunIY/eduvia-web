import type {
  MarketplaceFaqDto,
  MarketplaceOrganizationDetailDto,
  MarketplaceOrganizationDto,
  MarketplacePlanSummaryDto,
  MarketplaceStartingPriceDto,
  MarketplaceSubjectDto,
} from '@/shared/api/generated';
import { MarketplaceTeacherProfile } from './marketplace-teacher-profile.entity';

export type MarketplaceOrganizationProps = MarketplaceOrganizationDto;

export class MarketplaceOrganization {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly description: string | null;
  readonly logoUrl: string | null;
  readonly coverImageUrl: string | null;
  readonly websiteUrl: string | null;
  readonly country: string;
  readonly supportedCountries: string[];
  readonly timezone: string;
  readonly acceptingTeachers: boolean;
  readonly acceptingTeachersFor: string[];
  readonly subjects: MarketplaceSubjectDto[];
  readonly teacherCount: number;
  readonly studentCount: number;
  readonly activePlansCount: number;
  readonly startingPrice: MarketplaceStartingPriceDto | null;

  constructor(props: MarketplaceOrganizationProps) {
    this.id = props.id;
    this.name = props.name;
    this.slug = props.slug;
    this.description = props.description ?? null;
    this.logoUrl = props.logoUrl ?? null;
    this.coverImageUrl = props.coverImageUrl ?? null;
    this.websiteUrl = props.websiteUrl ?? null;
    this.country = props.country;
    this.supportedCountries = props.supportedCountries ?? [];
    this.timezone = props.timezone;
    this.acceptingTeachers = props.acceptingTeachers;
    this.acceptingTeachersFor = props.acceptingTeachersFor ?? [];
    this.subjects = props.subjects ?? [];
    this.teacherCount = props.teacherCount ?? 0;
    this.studentCount = props.studentCount ?? 0;
    this.activePlansCount = props.activePlansCount ?? 0;
    this.startingPrice = props.startingPrice ?? null;
  }

  static fromDto(dto: MarketplaceOrganizationDto): MarketplaceOrganization {
    return new MarketplaceOrganization(dto);
  }

  hasPlans(): boolean {
    return this.activePlansCount > 0 || Boolean(this.startingPrice);
  }

  isHiring(): boolean {
    return this.acceptingTeachers;
  }

  isHiringFor(subjectId: string): boolean {
    return (
      this.acceptingTeachers && this.acceptingTeachersFor.includes(subjectId)
    );
  }

  matchesSearch(query: string): boolean {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const subjectNames = this.subjects.map((s) => s.name).join(' ');
    return `${this.name} ${this.description ?? ''} ${this.country} ${subjectNames}`
      .toLowerCase()
      .includes(q);
  }
}

export interface MarketplaceOrganizationDetailProps
  extends Omit<MarketplaceOrganizationDetailDto, 'founder' | 'teachers'> {
  founder: MarketplaceTeacherProfile | null;
  teachers: MarketplaceTeacherProfile[];
}

export class MarketplaceOrganizationDetail {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly description: string | null;
  readonly logoUrl: string | null;
  readonly coverImageUrl: string | null;
  readonly marketplaceFaqs: MarketplaceFaqDto[];
  readonly websiteUrl: string | null;
  readonly country: string;
  readonly supportedCountries: string[];
  readonly timezone: string;
  readonly status: string;
  readonly marketplaceListed: boolean;
  readonly acceptingTeachers: boolean;
  readonly acceptingTeachersFor: string[];
  readonly subjects: MarketplaceSubjectDto[];
  readonly plans: MarketplacePlanSummaryDto[];
  readonly teacherCount: number;
  readonly studentCount: number;
  readonly activeClassroomCount: number;
  readonly founder: MarketplaceTeacherProfile | null;
  readonly teachers: MarketplaceTeacherProfile[];

  constructor(props: MarketplaceOrganizationDetailProps) {
    this.id = props.id;
    this.name = props.name;
    this.slug = props.slug;
    this.description = props.description ?? null;
    this.logoUrl = props.logoUrl ?? null;
    this.coverImageUrl = props.coverImageUrl ?? null;
    this.marketplaceFaqs = props.marketplaceFaqs ?? [];
    this.websiteUrl = props.websiteUrl ?? null;
    this.country = props.country;
    this.supportedCountries = props.supportedCountries ?? [];
    this.timezone = props.timezone;
    this.status = props.status;
    this.marketplaceListed = props.marketplaceListed;
    this.acceptingTeachers = props.acceptingTeachers;
    this.acceptingTeachersFor = props.acceptingTeachersFor ?? [];
    this.subjects = props.subjects ?? [];
    this.plans = props.plans ?? [];
    this.teacherCount = props.teacherCount;
    this.studentCount = props.studentCount;
    this.activeClassroomCount = props.activeClassroomCount;
    this.founder = props.founder;
    this.teachers = props.teachers;
  }

  static fromDto(
    dto: MarketplaceOrganizationDetailDto,
  ): MarketplaceOrganizationDetail {
    return new MarketplaceOrganizationDetail({
      ...dto,
      founder: dto.founder
        ? MarketplaceTeacherProfile.fromDto(dto.founder)
        : null,
      teachers: (dto.teachers ?? []).map((teacher) =>
        MarketplaceTeacherProfile.fromDto(teacher),
      ),
    });
  }

  get allEducators(): MarketplaceTeacherProfile[] {
    const map = new Map<string, MarketplaceTeacherProfile>();
    if (this.founder) {
      map.set(this.founder.userId, this.founder);
    }
    for (const teacher of this.teachers) {
      if (!map.has(teacher.userId)) {
        map.set(teacher.userId, teacher);
      }
    }
    return Array.from(map.values());
  }

  get hiringSubjectIds(): Set<string> {
    return new Set(this.acceptingTeachersFor);
  }

  lowestPlan(): MarketplacePlanSummaryDto | null {
    if (!this.plans.length) return null;
    return this.plans.reduce((lowest, current) =>
      current.priceAmount < lowest.priceAmount ? current : lowest,
    );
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
      supportedCountries: this.supportedCountries,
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
