import type { EduviaRole, OrganizationPermission } from "../auth";
import { APP_ROUTES } from "@/shared/constant/routes.constants";

export type AppFeatureId =
  | "dashboard.home"
  | "ai.commandCenter"
  | "ai.delegation"
  | "teaching.classrooms"
  | "teaching.classrooms.create"
  | "teaching.classrooms.edit"
  | "teaching.classrooms.students"
  | "teaching.lessons"
  | "teaching.lessons.schedule"
  | "teaching.curriculum"
  | "teaching.questions"
  | "teaching.questions.create"
  | "teaching.questions.update"
  | "teaching.questions.publish"
  | "teaching.questions.delete"
  | "teaching.assessments"
  | "teaching.reports"
  | "teaching.reports.approveAi"
  | "learners.progress"
  | "communication.messages"
  | "org.profileMarketplace"
  | "org.members"
  | "org.members.invite"
  | "org.roles"
  | "org.applications"
  | "org.parents"
  | "org.subjects"
  | "org.analytics"
  | "org.schedulingAutomation"
  | "org.policies"
  | "org.billing.subscription"
  | "org.billing.paymentMethods"
  | "org.billing.tuitionPlans"
  | "org.billing.walletPayouts"
  | "org.billing.invoicesRefunds";

export interface FeatureAccessRule {
  readonly id: AppFeatureId;
  readonly label: string;
  readonly route?: string;
  readonly requiresActiveOrg: boolean;
  readonly allowedUserTypes: readonly EduviaRole[];
  /**
   * User must hold AT LEAST ONE of these permissions to view the feature.
   * Empty array means any active member of an allowed userType may view it.
   */
  readonly viewPermissions: readonly OrganizationPermission[];
  /**
   * User must hold AT LEAST ONE of these permissions to mutate/manage the feature.
   * Empty array means view-only or governed purely by viewPermissions.
   */
  readonly managePermissions: readonly OrganizationPermission[];
  /**
   * If true, non-org roles (e.g., student, parent, platform admin) bypass org permission checks
   * when their userType is in `allowedUserTypes`.
   */
  readonly bypassOrgPermissionsForNonOrgRoles?: boolean;
}

export const APP_FEATURE_REGISTRY: Record<AppFeatureId, FeatureAccessRule> = {
  "dashboard.home": {
    id: "dashboard.home",
    label: "Home",
    route: APP_ROUTES.DASHBOARD,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "student", "admin"],
    viewPermissions: [],
    managePermissions: [],
    bypassOrgPermissionsForNonOrgRoles: true,
  },
  "ai.commandCenter": {
    id: "ai.commandCenter",
    label: "Command Center",
    route: APP_ROUTES.COMMAND_CENTER,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "student", "admin"],
    viewPermissions: ["ai:assistant:use"],
    managePermissions: ["ai:assistant:use"],
    bypassOrgPermissionsForNonOrgRoles: true,
  },
  "ai.delegation": {
    id: "ai.delegation",
    label: "AI Delegation",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["ai:delegation:manage"],
    managePermissions: ["ai:delegation:manage"],
  },
  "teaching.classrooms": {
    id: "teaching.classrooms",
    label: "Classrooms",
    route: APP_ROUTES.CLASSROOMS,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "student", "admin"],
    viewPermissions: ["classrooms:read"],
    managePermissions: ["classrooms:create", "classrooms:update"],
    bypassOrgPermissionsForNonOrgRoles: true,
  },
  "teaching.classrooms.create": {
    id: "teaching.classrooms.create",
    label: "Create Classroom",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["classrooms:create"],
    managePermissions: ["classrooms:create"],
  },
  "teaching.classrooms.edit": {
    id: "teaching.classrooms.edit",
    label: "Edit Classroom",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["classrooms:read"],
    managePermissions: ["classrooms:update"],
  },
  "teaching.classrooms.students": {
    id: "teaching.classrooms.students",
    label: "Classroom Learners",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["classrooms:read"],
    managePermissions: ["classrooms:manage_students"],
  },
  "teaching.lessons": {
    id: "teaching.lessons",
    label: "Calendar & Lessons",
    route: APP_ROUTES.CALENDAR,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "student", "parent", "admin"],
    viewPermissions: ["lessons:read"],
    managePermissions: ["lessons:manage"],
    bypassOrgPermissionsForNonOrgRoles: true,
  },
  "teaching.lessons.schedule": {
    id: "teaching.lessons.schedule",
    label: "Schedule Lessons",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["lessons:schedule"],
    managePermissions: ["lessons:schedule"],
  },
  "teaching.curriculum": {
    id: "teaching.curriculum",
    label: "Curriculum",
    route: APP_ROUTES.CURRICULUM,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["curriculum:read"],
    managePermissions: ["curriculum:manage"],
    bypassOrgPermissionsForNonOrgRoles: true,
  },
  "teaching.questions": {
    id: "teaching.questions",
    label: "Question Bank",
    route: APP_ROUTES.QUESTIONS,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["questions:read"],
    managePermissions: [
      "questions:create",
      "questions:update",
      "questions:publish",
      "questions:delete",
    ],
  },
  "teaching.questions.create": {
    id: "teaching.questions.create",
    label: "Create Questions",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["questions:create"],
    managePermissions: ["questions:create"],
  },
  "teaching.questions.update": {
    id: "teaching.questions.update",
    label: "Update Questions",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["questions:read"],
    managePermissions: ["questions:update"],
  },
  "teaching.questions.publish": {
    id: "teaching.questions.publish",
    label: "Publish Questions",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["questions:publish"],
    managePermissions: ["questions:publish"],
  },
  "teaching.questions.delete": {
    id: "teaching.questions.delete",
    label: "Delete Questions",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["questions:delete"],
    managePermissions: ["questions:delete"],
  },
  "teaching.assessments": {
    id: "teaching.assessments",
    label: "Assessments",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["assessments:read"],
    managePermissions: [
      "assessments:create",
      "assessments:mark",
      "assessments:finalize",
    ],
  },
  "teaching.reports": {
    id: "teaching.reports",
    label: "Lesson Reports",
    route: APP_ROUTES.LESSON_REPORTS,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["reports:read"],
    managePermissions: [
      "reports:create",
      "reports:update",
      "reports:submit",
    ],
  },
  "teaching.reports.approveAi": {
    id: "teaching.reports.approveAi",
    label: "Approve AI Reports",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["reports:read"],
    managePermissions: ["reports:approve_ai"],
  },
  "learners.progress": {
    id: "learners.progress",
    label: "Student Progress",
    route: APP_ROUTES.STUDENT_PROGRESS,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["progress:read"],
    managePermissions: ["progress:read"],
  },
  "communication.messages": {
    id: "communication.messages",
    label: "Messages",
    route: APP_ROUTES.MESSAGES,
    requiresActiveOrg: false,
    allowedUserTypes: ["teacher", "student", "parent", "admin"],
    viewPermissions: ["conversations:read"],
    managePermissions: ["conversations:manage"],
    bypassOrgPermissionsForNonOrgRoles: true,
  },
  "org.profileMarketplace": {
    id: "org.profileMarketplace",
    label: "Marketplace & Listing",
    route: APP_ROUTES.ORGANIZATION_MARKETPLACE_SETTINGS,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: [
      "organization:read",
      "organization:update",
      "organization:marketplace:manage",
      "applications:review",
    ],
    managePermissions: [
      "organization:update",
      "organization:marketplace:manage",
    ],
  },
  "org.members": {
    id: "org.members",
    label: "Team & Members",
    route: APP_ROUTES.MEMBERS,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["members:read"],
    managePermissions: ["members:manage"],
  },
  "org.members.invite": {
    id: "org.members.invite",
    label: "Invite Members",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["members:read"],
    managePermissions: ["members:invite"],
  },
  "org.roles": {
    id: "org.roles",
    label: "Roles & Permissions",
    route: APP_ROUTES.ROLES,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["roles:read"],
    managePermissions: ["roles:manage"],
  },
  "org.applications": {
    id: "org.applications",
    label: "Applications",
    route: APP_ROUTES.APPLICATIONS,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["applications:read"],
    managePermissions: ["applications:review"],
  },
  "org.parents": {
    id: "org.parents",
    label: "Parents",
    route: APP_ROUTES.PARENTS,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["parents:read", "parents:manage"],
    managePermissions: ["parents:manage"],
  },
  "org.subjects": {
    id: "org.subjects",
    label: "Subjects",
    route: APP_ROUTES.SUBJECTS,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["subjects:read"],
    managePermissions: ["subjects:create", "subjects:update"],
    bypassOrgPermissionsForNonOrgRoles: true,
  },
  "org.analytics": {
    id: "org.analytics",
    label: "Analytics",
    route: APP_ROUTES.ANALYTICS,
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["analytics:read"],
    managePermissions: ["analytics:read"],
  },
  "org.schedulingAutomation": {
    id: "org.schedulingAutomation",
    label: "Scheduling & Automation",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: [
      "organization:read",
      "organization:update",
      "organization:scheduling:manage",
    ],
    managePermissions: [
      "organization:scheduling:manage",
      "organization:update",
    ],
  },
  "org.policies": {
    id: "org.policies",
    label: "Policies",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: [
      "organization:policy:read",
      "organization:policy:update",
      "organization:read",
    ],
    managePermissions: ["organization:policy:update"],
  },
  "org.billing.subscription": {
    id: "org.billing.subscription",
    label: "Subscription & AI Quota",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["billing:read", "billing:manage"],
    managePermissions: ["billing:manage"],
  },
  "org.billing.paymentMethods": {
    id: "org.billing.paymentMethods",
    label: "Billing & Payment Methods",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["billing:read", "billing:manage"],
    managePermissions: ["billing:manage"],
  },
  "org.billing.tuitionPlans": {
    id: "org.billing.tuitionPlans",
    label: "Tuition Plans",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: [
      "billing:read",
      "billing:manage",
      "organization:marketplace:manage",
    ],
    managePermissions: [
      "billing:manage",
      "organization:marketplace:manage",
    ],
  },
  "org.billing.walletPayouts": {
    id: "org.billing.walletPayouts",
    label: "Wallet & Payouts",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["billing:read", "billing:manage"],
    managePermissions: ["billing:manage"],
  },
  "org.billing.invoicesRefunds": {
    id: "org.billing.invoicesRefunds",
    label: "Invoices & Refunds",
    requiresActiveOrg: true,
    allowedUserTypes: ["teacher", "admin"],
    viewPermissions: ["billing:read", "billing:manage"],
    managePermissions: ["billing:manage"],
  },
};
