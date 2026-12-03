import type {
  MarketplaceTeacherAccomplishmentDto,
  MarketplaceTeacherAffiliatedAcademyDto,
  MarketplaceTeacherCareerStatsDto,
  MarketplaceTeacherProfileDto,
} from '@/shared/api/generated';

export type MarketplaceTeacherProfileProps = MarketplaceTeacherProfileDto;

export class MarketplaceTeacherProfile {
  readonly userId: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly fullName: string;
  readonly avatarUrl: string | null;
  readonly headline: string | null;
  readonly bio: string | null;
  readonly qualification: string;
  readonly yearOfExperience: number;
  readonly subjects: string[];
  readonly accomplishments: MarketplaceTeacherAccomplishmentDto[];
  readonly careerStats: MarketplaceTeacherCareerStatsDto;
  readonly affiliations: MarketplaceTeacherAffiliatedAcademyDto[];
  readonly memberSince: string;

  constructor(props: MarketplaceTeacherProfileProps) {
    this.userId = props.userId;
    this.firstName = props.firstName;
    this.lastName = props.lastName;
    this.fullName = props.fullName;
    this.avatarUrl = props.avatarUrl ?? null;
    this.headline = props.headline ?? null;
    this.bio = props.bio ?? null;
    this.qualification = props.qualification;
    this.yearOfExperience = props.yearOfExperience;
    this.subjects = props.subjects ?? [];
    this.accomplishments = props.accomplishments ?? [];
    this.careerStats = props.careerStats;
    this.affiliations = props.affiliations ?? [];
    this.memberSince = props.memberSince;
  }

  static fromDto(
    dto: MarketplaceTeacherProfileDto,
  ): MarketplaceTeacherProfile {
    return new MarketplaceTeacherProfile(dto);
  }

  get displayName(): string {
    return (
      this.fullName?.trim() ||
      [this.firstName, this.lastName].filter(Boolean).join(' ').trim() ||
      'Eduvia Educator'
    );
  }

  get initials(): string {
    const parts = this.displayName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return this.displayName.slice(0, 2).toUpperCase() || 'ED';
  }

  get memberSinceYear(): number | null {
    const parsed = new Date(this.memberSince);
    return Number.isNaN(parsed.getTime()) ? null : parsed.getFullYear();
  }

  teachesSubject(query: string): boolean {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return true;
    return this.subjects.some((subject) =>
      subject.toLowerCase().includes(normalized),
    );
  }
}
