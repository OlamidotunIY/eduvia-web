import { useMemo, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { ShieldCheck } from "lucide-react";
import { DataCard } from "@/shared/composites/data-card";
import { DataTable } from "@/shared/composites/data-table";
import { DataViewToggle } from "@/shared/composites/data-view";
import { systemSettingsStore } from "@/shared/store";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import type { OrganizationRoleDefinition } from "@/shared/domain";
import { RoleCard } from "./role-card";
import { createRoleColumns, roleColumnLabels } from "./role-columns";

interface RolesTableProps {
  roles: OrganizationRoleDefinition[];
  selectedRoleId?: string | null;
  isLoading?: boolean;
  isReloading?: boolean;
  onReload?: () => void;
  onSelectRole: (role: OrganizationRoleDefinition) => void;
  canManage?: boolean;
}

export function RolesTable({
  roles,
  selectedRoleId,
  isLoading,
  isReloading,
  onReload,
  onSelectRole,
  canManage = true,
}: RolesTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const viewMode = systemSettingsStore((state) => state.roles.viewMode);
  const setViewMode = systemSettingsStore((state) => state.setViewMode);
  const filterForm = useForm({
    defaultValues: {
      typeFilter: "all" as "all" | "system" | "custom",
    },
  });

  const columns = useMemo(
    () =>
      createRoleColumns({
        onOpenEdit: onSelectRole,
        canManage,
      }),
    [onSelectRole, canManage],
  );

  return (
    <filterForm.Subscribe selector={(state) => state.values}>
      {({ typeFilter }) => {
        const filteredRoles = roles.filter((role) => {
          if (typeFilter === "system" && !role.isSystem) return false;
          if (typeFilter === "custom" && role.isSystem) return false;
          return true;
        });

        const isFiltered = typeFilter !== "all";

        const filterSlot = (
          <div className="flex items-center gap-2 shrink-0">
            <filterForm.Field name="typeFilter">
              {(field) => (
                <Select
                  value={field.state.value}
                  onValueChange={(val) =>
                    field.handleChange((val as "all" | "system" | "custom") ?? "all")
                  }
                >
                  <SelectTrigger size="sm" className="h-8 shrink-0 min-w-36 rounded-lg text-xs">
                    <SelectValue>
                      {field.state.value === "all"
                        ? "All role types"
                        : field.state.value === "system"
                          ? "System roles"
                          : "Custom roles"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    <SelectItem value="all">All role types</SelectItem>
                    <SelectItem value="system">System roles</SelectItem>
                    <SelectItem value="custom">Custom roles</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </filterForm.Field>
          </div>
        );

        const viewToggle = (
          <DataViewToggle
            value={viewMode}
            onChange={(nextMode) => setViewMode("roles", nextMode)}
          />
        );

        if (viewMode === "card") {
          return (
            <DataCard
              data={filteredRoles}
              getItemKey={(role) => role.id}
              isLoading={isLoading}
              isReloading={isReloading}
              onReload={onReload}
              filterSlot={filterSlot}
              isFiltered={isFiltered}
              searchValue={searchQuery}
              onSearchChange={setSearchQuery}
              getSearchText={(role) =>
                `${role.name} ${role.description ?? ""}`.trim()
              }
              searchPlaceholder="Search roles by name or description..."
              toolbarActions={viewToggle}
              emptyIcon={ShieldCheck}
              emptyHeading="No roles found"
              emptyDescription="No organization roles match the selected filter."
              renderCard={(role) => (
                <RoleCard
                  role={role}
                  isSelected={role.id === selectedRoleId}
                  canManage={canManage}
                  onSelect={onSelectRole}
                />
              )}
            />
          );
        }

        return (
          <DataTable
            columns={columns}
            data={filteredRoles}
            isLoading={isLoading}
            isReloading={isReloading}
            onReload={onReload}
            filterSlot={filterSlot}
            isFiltered={isFiltered}
            searchKey="name"
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search roles by name or description..."
            onRowClick={onSelectRole}
            getRowClassName={(role) =>
              role.id === selectedRoleId
                ? "bg-emerald-500/5 ring-1 ring-emerald-500/30"
                : undefined
            }
            columnLabels={roleColumnLabels}
            toolbarActions={viewToggle}
            emptyIcon={ShieldCheck}
            emptyHeading="No roles found"
            emptyDescription="No organization roles match the selected filter."
          />
        );
      }}
    </filterForm.Subscribe>
  );
}
