export type ParentInvitationStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "expired"
  | "revoked";

export type ParentInvitationPricingMode =
  | "existing_plan"
  | "custom_price"
  | "waived_offline";

export type ParentInvitationBillingInterval =
  | "monthly"
  | "quarterly"
  | "annually";

export interface OrgParentDirectoryItem {
  parentUserId: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
  phoneNumber: string | null;
  activeSubscriptionsCount: number;
  totalSubscriptionsCount: number;
  children: Array<{
    studentId: string;
    firstName: string;
    lastName: string;
    gradeLevel: string | null;
    enrollments: Array<{
      enrollmentId: string;
      classroomId: string;
      classroomName: string;
      subjectName: string;
      status: string;
    }>;
  }>;
  joinedAt: string;
}

export interface ParentInvitationSummary {
  id: string;
  orgId: string;
  inviterUserId: string;
  inviteeEmail: string;
  inviteeName: string | null;
  studentNameHint: string | null;
  subjectId: string;
  subjectName: string;
  classroomId: string;
  classroomName: string;
  scheduleSummary: string;
  pricingMode: ParentInvitationPricingMode;
  planId: string | null;
  priceAmount: number;
  currency: string;
  billingInterval: ParentInvitationBillingInterval;
  lessonsPerWeek: number;
  lessonsPerInterval: number;
  selectedFormat: string;
  personalNote: string | null;
  status: ParentInvitationStatus;
  expiresAt: string;
  sentAt: string;
  lastResentAt: string | null;
  acceptedAt: string | null;
  revokedAt: string | null;
  enrolledStudentId: string | null;
  enrolledStudentName: string | null;
  subscriptionId: string | null;
  enrollmentId: string | null;
  createdAt: string;
}

export interface CreateParentInvitationInput {
  inviteeEmail: string;
  inviteeName?: string;
  studentNameHint?: string;
  classroomId: string;
  pricingMode: ParentInvitationPricingMode;
  planId?: string;
  priceAmount?: number;
  currency?: string;
  billingInterval?: ParentInvitationBillingInterval;
  lessonsPerWeek?: number;
  selectedFormat?: string;
  expiresInDays?: number;
  personalNote?: string;
}

export interface CreateParentInvitationResponse {
  invitation: ParentInvitationSummary;
  inviteUrl: string;
  emailSent: boolean;
}

export interface PublicParentInvitationPreview {
  id: string;
  status: ParentInvitationStatus;
  expiresAt: string;
  inviteeEmail: string;
  inviteeEmailMasked: string;
  inviteeName: string | null;
  studentNameHint: string | null;
  accountExists: boolean;
  organization: {
    id: string;
    name: string;
    slug: string | null;
    logoUrl: string | null;
  };
  subject: {
    id: string;
    name: string;
  };
  classroom: {
    id: string;
    name: string;
    lessonDurationMins: number;
    maxStudents: number;
    activeStudentCount: number;
    scheduleSummary: string;
    timezone: string;
    startTime: string;
  };
  offer: {
    pricingMode: ParentInvitationPricingMode;
    planId: string | null;
    priceAmount: number;
    currency: string;
    billingInterval: ParentInvitationBillingInterval;
    lessonsPerWeek: number;
    lessonsPerInterval: number;
    selectedFormat: string;
    personalNote: string | null;
    isFree: boolean;
  };
}

export interface ParentInvitationCheckoutIntentResponse {
  subscriptionId: string;
  stripeSubscriptionId: string;
  clientSecret: string;
  amountMinor: number;
  currency: string;
  appliedPlatformFeeBps: number;
  acquisitionSource: "direct_invite";
}

export interface CompleteParentInvitationResponse {
  invitationId: string;
  status: "accepted";
  subscriptionId: string;
  enrollmentId: string;
  classroomId: string;
  studentId: string;
  alreadyCompleted: boolean;
}

export function formatMinorPrice(
  amountMinor: number,
  currency: string,
  billingInterval?: string,
  pricingMode?: string,
): string {
  if (pricingMode === "waived_offline" || amountMinor <= 0) {
    return "Free / Billed Offline";
  }
  const major = amountMinor / 100;
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: (currency || "USD").toUpperCase(),
    minimumFractionDigits: major % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(major);

  if (!billingInterval) return formatted;
  const suffix =
    billingInterval === "annually"
      ? "/yr"
      : billingInterval === "quarterly"
        ? "/qtr"
        : "/mo";
  return `${formatted}${suffix}`;
}
