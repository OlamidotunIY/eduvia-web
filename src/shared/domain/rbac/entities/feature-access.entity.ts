import type {
  CurrentUserBootstrap,
  EduviaRole,
  OrganizationPermission,
} from "../../auth";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import {
  APP_FEATURE_REGISTRY,
  type AppFeatureId,
  type FeatureAccessRule,
} from "../feature-registry";

export interface FeatureAccessResolution {
  readonly featureId: AppFeatureId;
  readonly label: string;
  readonly canView: boolean;
  readonly canManage: boolean;
  readonly isReadOnly: boolean;
  readonly requiredViewPermissions: readonly OrganizationPermission[];
  readonly requiredManagePermissions: readonly OrganizationPermission[];
}

/**
 * Rich domain entity encapsulating the logged-in user's effective RBAC access
 * across all frontend features. Strictly fail-closed for organization features:
 * an empty permissions list never grants permission-gated access.
 */
export class FeatureAccessContext {
  private readonly currentUser: CurrentUserBootstrap | null;
  private readonly permissionSet: ReadonlySet<OrganizationPermission>;

  constructor(currentUser: CurrentUserBootstrap | null) {
    this.currentUser = currentUser;
    this.permissionSet = new Set(
      currentUser?.activeOrganization?.permissions ?? [],
    );
  }

  public static fromBootstrap(
    currentUser: CurrentUserBootstrap | null,
  ): FeatureAccessContext {
    return new FeatureAccessContext(currentUser);
  }

  public get isAuthenticated(): boolean {
    return this.currentUser !== null;
  }

  public get userType(): EduviaRole | null {
    return this.currentUser?.user.userType ?? null;
  }

  public get activeOrganizationId(): string | null {
    return this.currentUser?.activeOrganization?.id ?? null;
  }

  public get activeRoleName(): string | null {
    return (
      this.currentUser?.activeOrganization?.roleName ??
      this.currentUser?.activeOrganization?.role ??
      null
    );
  }

  public get permissions(): readonly OrganizationPermission[] {
    return this.currentUser?.activeOrganization?.permissions ?? [];
  }

  public hasPermission(permission: OrganizationPermission): boolean {
    return this.permissionSet.has(permission);
  }

  public hasAnyPermission(
    permissions: readonly OrganizationPermission[],
  ): boolean {
    if (permissions.length === 0) return true;
    return permissions.some((permission) => this.permissionSet.has(permission));
  }

  public hasAllPermissions(
    permissions: readonly OrganizationPermission[],
  ): boolean {
    return permissions.every((permission) => this.permissionSet.has(permission));
  }

  public canView(featureId: AppFeatureId): boolean {
    const rule = APP_FEATURE_REGISTRY[featureId];
    return this.evaluateView(rule);
  }

  public canManage(featureId: AppFeatureId): boolean {
    const rule = APP_FEATURE_REGISTRY[featureId];
    if (!this.evaluateView(rule)) return false;
    return this.evaluateManage(rule);
  }

  public isReadOnly(featureId: AppFeatureId): boolean {
    return this.canView(featureId) && !this.canManage(featureId);
  }

  public getAccess(featureId: AppFeatureId): FeatureAccessResolution {
    const rule = APP_FEATURE_REGISTRY[featureId];
    const canView = this.evaluateView(rule);
    const canManage = canView && this.evaluateManage(rule);
    return {
      featureId,
      label: rule.label,
      canView,
      canManage,
      isReadOnly: canView && !canManage,
      requiredViewPermissions: rule.viewPermissions,
      requiredManagePermissions: rule.managePermissions,
    };
  }

  public getFirstAccessibleRoute(): string {
    const role = this.userType;
    if (role === "parent") return APP_ROUTES.CHILDREN;
    if (role === "student") return "/learning";
    if (role === "admin") return APP_ROUTES.COMMAND_CENTER;

    const candidates: AppFeatureId[] = [
      "ai.commandCenter",
      "teaching.classrooms",
      "teaching.lessons",
      "communication.messages",
      "teaching.curriculum",
      "teaching.questions",
      "teaching.reports",
      "learners.progress",
      "org.members",
      "org.profileMarketplace",
    ];
    for (const featureId of candidates) {
      if (this.canView(featureId)) {
        const route = APP_FEATURE_REGISTRY[featureId].route;
        if (route) return route;
      }
    }
    return APP_ROUTES.NOTIFICATIONS;
  }

  private evaluateView(rule: FeatureAccessRule): boolean {
    const role = this.userType;
    if (!role || !rule.allowedUserTypes.includes(role)) {
      return false;
    }

    const isNonOrgRole =
      role === "parent" || role === "student" || role === "admin";
    if (isNonOrgRole && rule.bypassOrgPermissionsForNonOrgRoles) {
      return true;
    }

    if (rule.requiresActiveOrg && !this.activeOrganizationId) {
      return false;
    }

    if (!this.activeOrganizationId) {
      return rule.viewPermissions.length === 0;
    }

    return this.hasAnyPermission(rule.viewPermissions);
  }

  private evaluateManage(rule: FeatureAccessRule): boolean {
    const role = this.userType;
    if (!role) return false;

    const isNonOrgRole =
      role === "parent" || role === "student" || role === "admin";
    if (isNonOrgRole && rule.bypassOrgPermissionsForNonOrgRoles) {
      return role === "admin";
    }

    if (rule.managePermissions.length === 0) {
      return true;
    }

    return this.hasAnyPermission(rule.managePermissions);
  }
}
