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

export function getRoleIcon(role: OrganizationRoleDefinition) {
  const key = (role.key ?? "").toLowerCase();
  const name = role.name.toLowerCase();

  if (key.includes("owner") || name.includes("owner")) {
    return Crown;
  }
  if (key.includes("admin") || name.includes("admin")) {
    return UsersRound;
  }
  if (key.includes("lead") || name.includes("lead")) {
    return GraduationCap;
  }
  if (key.includes("coordinator") || name.includes("coordinator")) {
    return Layers;
  }
  if (key.includes("assistant") || name.includes("assistant")) {
    return Users;
  }
  if (key.includes("teacher") || name.includes("teacher")) {
    return UserCheck;
  }
  return ShieldCheck;
}
