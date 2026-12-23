import type {
  OrganizationMemberDto,
  OrganizationMemberUserDto,
} from '@/shared/api/generated';

export type OrganizationMemberProps = OrganizationMemberDto & {
  isInvitation?: boolean;
  invitationId?: string | null;
  invitedAt?: string | null;
  expiresAt?: string | null;
};

export class OrganizationMemberRecord {
  readonly id: string;
  readonly orgId: string;
  readonly userId: string;
  readonly role: string;
  readonly roleId: string | null;
  readonly subjects: string[];
  readonly status: string;
  readonly joinedAt: string;
  readonly updatedAt: string;
  readonly fullName: string | null;
  readonly firstName: string | null;
  readonly lastName: string | null;
  readonly email: string | null;
  readonly image: string | null;
  readonly avatarUrl: string | null;
  readonly user: OrganizationMemberUserDto | null;
  readonly isInvitation: boolean;
  readonly invitationId: string | null;
  readonly invitedAt: string | null;
  readonly expiresAt: string | null;

  constructor(props: OrganizationMemberProps) {
    this.id = props.id;
    this.orgId = props.orgId;
    this.userId = props.userId;
    this.role = props.role;
    this.roleId = props.roleId ?? null;
    this.subjects = props.subjects ?? [];
    this.status = props.status;
    this.joinedAt = props.joinedAt;
    this.updatedAt = props.updatedAt;
    this.user = props.user ?? null;
    this.isInvitation = Boolean(props.isInvitation);
    this.invitationId = props.invitationId ?? null;
    this.invitedAt = props.invitedAt ?? null;
    this.expiresAt = props.expiresAt ?? null;
    this.firstName = props.firstName ?? props.user?.firstName ?? null;
    this.lastName = props.lastName ?? props.user?.lastName ?? null;
    this.fullName =
      props.fullName ??
      props.user?.fullName ??
      ([this.firstName, this.lastName].filter(Boolean).join(' ').trim() ||
        null);
    this.email = props.email ?? props.user?.email ?? null;
    this.image = props.image ?? props.user?.image ?? null;
    this.avatarUrl =
      props.avatarUrl ?? props.image ?? props.user?.avatarUrl ?? props.user?.image ?? null;
  }

  static fromDto(dto: OrganizationMemberProps): OrganizationMemberRecord {
    return new OrganizationMemberRecord(dto);
  }

  isOwner(): boolean {
    return this.role === 'OrgOwner' || this.role === 'owner';
  }

  isSuspended(): boolean {
    return this.status === 'suspended';
  }

  isActive(): boolean {
    return this.status === 'active';
  }

  isPendingInvitation(): boolean {
    return (
      this.isInvitation ||
      this.status === 'pending' ||
      this.status === 'expired' ||
      this.status === 'declined' ||
      this.status === 'revoked'
    );
  }

  get displayName(): string {
    return (
      this.fullName?.trim() ||
      [this.firstName, this.lastName].filter(Boolean).join(' ').trim() ||
      this.email ||
      `Member ${this.userId.slice(0, 8)}`
    );
  }

  getDisplayName(): string {
    return this.displayName;
  }

  get displayEmail(): string {
    return this.email || 'No email available';
  }
}
