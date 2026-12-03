import type {
  PlanDiscountDto,
  SubscriptionPlanDto,
} from '@/shared/api/generated';

export type OrgSubscriptionPlanProps = SubscriptionPlanDto;

export class OrgSubscriptionPlan {
  readonly id: string;
  readonly orgId: string;
  readonly subjectId: string;
  readonly name: string;
  readonly description: string | null;
  readonly priceAmount: number;
  readonly currency: string;
  readonly billingInterval: SubscriptionPlanDto['billingInterval'];
  readonly lessonsPerInterval: number;
  readonly isActive: boolean;
  readonly stripePriceId: string | null;
  readonly paypalPlanId: string | null;
  readonly discounts: PlanDiscountDto[];
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(props: OrgSubscriptionPlanProps) {
    this.id = props.id;
    this.orgId = props.orgId;
    this.subjectId = props.subjectId;
    this.name = props.name;
    this.description = props.description ?? null;
    this.priceAmount = props.priceAmount;
    this.currency = props.currency;
    this.billingInterval = props.billingInterval;
    this.lessonsPerInterval = props.lessonsPerInterval;
    this.isActive = props.isActive;
    this.stripePriceId = props.stripePriceId ?? null;
    this.paypalPlanId = props.paypalPlanId ?? null;
    this.discounts = props.discounts ?? [];
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static fromDto(dto: SubscriptionPlanDto): OrgSubscriptionPlan {
    return new OrgSubscriptionPlan(dto);
  }

  get activeDiscounts(): PlanDiscountDto[] {
    return this.discounts.filter((discount) => discount.isActive);
  }

  get intervalLabel(): string {
    switch (this.billingInterval) {
      case 'quarterly':
        return 'Quarterly';
      case 'annually':
        return 'Annually';
      case 'monthly':
      default:
        return 'Monthly';
    }
  }

  get formattedPrice(): string {
    return `${this.currency} ${Number(this.priceAmount).toLocaleString()}`;
  }
}
