import type { OrganizationRoleResponseDto } from '@/shared/api/generated';
import type { OrganizationPermissionKey } from './organization-permission.entity';

export type OrganizationRoleProps = OrganizationRoleResponseDto;

export class OrganizationRoleDefinition {
  readonly id: string;
  readonly orgId: string;
  readonly key: OrganizationRoleResponseDto['key'];
  readonly name: string;
  readonly description: string | null;
  readonly permissions: OrganizationPermissionKey[];
  readonly isSystem: boolean;
  readonly membersCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(props: OrganizationRoleProps) {
    this.id = props.id;
    this.orgId = props.orgId;
    this.key = props.key;
    this.name = props.name;
    this.description = props.description ?? null;
    this.permissions = props.permissions ?? [];
    this.isSystem = props.isSystem;
    this.membersCount = props.membersCount;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static fromDto(dto: OrganizationRoleResponseDto): OrganizationRoleDefinition {
    return new OrganizationRoleDefinition(dto);
  }

  hasPermission(permission: OrganizationPermissionKey): boolean {
    return this.permissions.includes(permission);
  }

  canDelete(): boolean {
    return !this.isSystem && this.membersCount === 0;
  }
}
