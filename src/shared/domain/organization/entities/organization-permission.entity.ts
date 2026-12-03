import type { OrganizationPermissionResponseDto } from '@/shared/api/generated';

export type OrganizationPermissionKey = OrganizationPermissionResponseDto['id'];
export type OrganizationPermissionProps = OrganizationPermissionResponseDto;

export class OrganizationPermissionItem {
  readonly id: OrganizationPermissionKey;
  readonly name: string;
  readonly category: string;
  readonly description: string | null;

  constructor(props: OrganizationPermissionProps) {
    this.id = props.id;
    this.name = props.name;
    this.category = props.category;
    this.description = props.description ?? null;
  }

  static fromDto(
    dto: OrganizationPermissionResponseDto,
  ): OrganizationPermissionItem {
    return new OrganizationPermissionItem(dto);
  }
}
