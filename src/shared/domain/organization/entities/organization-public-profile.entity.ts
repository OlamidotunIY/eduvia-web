import type {
  OrganizationFaqItemDto,
  OrganizationPublicProfileDto,
} from '@/shared/api/generated';

export type OrganizationPublicProfileProps = OrganizationPublicProfileDto;

export class OrganizationPublicProfile {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly description: string | null;
  readonly logoUrl: string | null;
  readonly coverImageUrl: string | null;
  readonly marketplaceFaqs: OrganizationFaqItemDto[];
  readonly websiteUrl: string | null;
  readonly contactEmail: string;
  readonly publicContactEmail: string | null;
  readonly country: string;
  readonly supportedCountries: string[];
  readonly timezone: string;
  readonly status: string;
  readonly marketplaceListed: boolean;
  readonly acceptingTeachers: boolean;

  constructor(props: OrganizationPublicProfileProps) {
    this.id = props.id;
    this.name = props.name;
    this.slug = props.slug;
    this.description = props.description ?? null;
    this.logoUrl = props.logoUrl ?? null;
    this.coverImageUrl = props.coverImageUrl ?? null;
    this.marketplaceFaqs = props.marketplaceFaqs ?? [];
    this.websiteUrl = props.websiteUrl ?? null;
    this.contactEmail = props.contactEmail;
    this.publicContactEmail = props.publicContactEmail ?? null;
    this.country = props.country;
    this.supportedCountries = props.supportedCountries ?? [];
    this.timezone = props.timezone;
    this.status = props.status;
    this.marketplaceListed = props.marketplaceListed;
    this.acceptingTeachers = props.acceptingTeachers;
  }

  static fromDto(dto: OrganizationPublicProfileDto): OrganizationPublicProfile {
    return new OrganizationPublicProfile(dto);
  }

  get hasCoverImage(): boolean {
    return Boolean(this.coverImageUrl?.trim());
  }

  get hasFaqs(): boolean {
    return this.marketplaceFaqs.length > 0;
  }

  isReadyForMarketplace(): boolean {
    return Boolean(
      this.name.trim() && this.description?.trim() && this.coverImageUrl?.trim(),
    );
  }
}
