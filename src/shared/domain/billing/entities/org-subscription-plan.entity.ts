import type {
  PlanDiscountDto,
  SubscriptionPlanDto,
} from '@/shared/api/generated';

export type OrgSubscriptionPlanProps = SubscriptionPlanDto;

export class OrgSubscriptionPlan {
  readonly id: string;
  readonly orgId: string;
  readonly subjectId: string | null;
  readonly appliesToAllSubjects: boolean;
  readonly subjectIds: string[];
  readonly name: string;
  readonly description: string | null;
  readonly priceAmount: number;
  readonly currency: string;
  readonly billingInterval: SubscriptionPlanDto['billingInterval'];
  readonly lessonsPerWeek: number;
  readonly lessonsPerInterval: number;
  readonly pricePerLesson: number;
  readonly defaultFormat: SubscriptionPlanDto['defaultFormat'];
  readonly allowOneOnOneUpgrade: boolean;
  readonly oneOnOneUpgradeAmount: number;
  readonly allowExtraLessons: boolean;
  readonly maxExtraLessonsPerWeek: number;
  readonly isActive: boolean;
  readonly stripeProductId: string | null;
  readonly stripePriceId: string | null;
  readonly paypalPlanId: string | null;
  readonly discounts: PlanDiscountDto[];
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(props: OrgSubscriptionPlanProps) {
    this.id = props.id;
    this.orgId = props.orgId;
    this.subjectId = props.subjectId ?? null;
    this.appliesToAllSubjects = props.appliesToAllSubjects ?? false;
    this.subjectIds = props.subjectIds ?? (props.subjectId ? [props.subjectId] : []);
    this.name = props.name;
    this.description = props.description ?? null;
    this.priceAmount = props.priceAmount;
    this.currency = props.currency;
    this.billingInterval = props.billingInterval;
    this.lessonsPerWeek = props.lessonsPerWeek ?? 2;
    this.lessonsPerInterval = props.lessonsPerInterval;
    this.pricePerLesson =
      props.pricePerLesson ??
      (props.lessonsPerInterval > 0
        ? Math.round(props.priceAmount / props.lessonsPerInterval)
        : props.priceAmount);
    this.defaultFormat = props.defaultFormat ?? 'group';
    this.allowOneOnOneUpgrade = props.allowOneOnOneUpgrade ?? false;
    this.oneOnOneUpgradeAmount = props.oneOnOneUpgradeAmount ?? 0;
    this.allowExtraLessons = props.allowExtraLessons ?? true;
    this.maxExtraLessonsPerWeek = props.maxExtraLessonsPerWeek ?? 3;
    this.isActive = props.isActive;
    this.stripeProductId = props.stripeProductId ?? null;
    this.stripePriceId = props.stripePriceId ?? null;
    this.paypalPlanId = props.paypalPlanId ?? null;
    this.discounts = props.discounts ?? [];
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static fromDto(dto: SubscriptionPlanDto): OrgSubscriptionPlan {
    return new OrgSubscriptionPlan(dto);
  }

  coversSubject(subjectId: string): boolean {
    if (this.appliesToAllSubjects) return true;
    return this.subjectIds.includes(subjectId) || this.subjectId === subjectId;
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
    return `${this.currency} ${(this.priceAmount / 100).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  get formattedPricePerLesson(): string {
    return `${this.currency} ${(this.pricePerLesson / 100).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}
