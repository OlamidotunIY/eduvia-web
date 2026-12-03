import { Navigate } from "react-router-dom";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { sessionStore } from "@/shared/store";
import {
  ParentLayout,
  PlatformAdminLayout,
  StudentLayout,
  TeacherLayout,
} from "./main";
import { MarketplaceLayout } from "./marketplace";

export function RoleLayout() {
  const currentUser = sessionStore((state) => state.currentUser);
  const role = currentUser?.user.userType;
  if (role === "teacher") {
    return currentUser?.activeOrganization ? (
      <TeacherLayout />
    ) : (
      <MarketplaceLayout />
    );
  }
  if (role === "parent") return <ParentLayout />;
  if (role === "student") return <StudentLayout />;
  if (role === "admin") return <PlatformAdminLayout />;
  return <Navigate to={APP_ROUTES.ONBOARDING} replace />;
}
