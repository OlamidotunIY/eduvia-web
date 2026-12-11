import {
  Crown,
  GraduationCap,
  Layers,
  ShieldCheck,
  UserCheck,
  Users,
  UsersRound,
} from "lucide-react";
import type { OrganizationRoleDefinition } from "@/shared/domain";

export function RoleTypeIcon({
  role,
  className = "size-4",
}: {
  role: OrganizationRoleDefinition;
  className?: string;
}) {
  const key = (role.key ?? "").toLowerCase();
  const name = role.name.toLowerCase();

  if (key.includes("owner") || name.includes("owner")) {
    return <Crown className={className} />;
  }
  if (key.includes("admin") || name.includes("admin")) {
    return <UsersRound className={className} />;
  }
  if (key.includes("lead") || name.includes("lead")) {
    return <GraduationCap className={className} />;
  }
  if (key.includes("coordinator") || name.includes("coordinator")) {
    return <Layers className={className} />;
  }
  if (key.includes("assistant") || name.includes("assistant")) {
    return <Users className={className} />;
  }
  if (key.includes("teacher") || name.includes("teacher")) {
    return <UserCheck className={className} />;
  }
  return <ShieldCheck className={className} />;
}
