import { useForm } from '@tanstack/react-form';
import { Check } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { OrganizationRoleDefinition } from '@/shared/domain';
import { cn } from '@/shared/lib/utils';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { useOrganizationRolesQuery } from '../../../application';
import { MarketplaceFieldCard } from './marketplace-field-card';
import type { RegisterMarketplaceField } from './types';

interface HiringRolesCardProps {
  organizationId: string;
  canEdit: boolean;
  registerField: RegisterMarketplaceField;
  onStatusChange: (status: string | null, error: string | null) => void;
}

export function HiringRolesCard({
  organizationId,
  canEdit,
  registerField,
  onStatusChange,
}: HiringRolesCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [savedRoleIds, setSavedRoleIds] = useState<string[]>([]);
  const rolesQuery = useOrganizationRolesQuery(organizationId);
  const orgRoles: OrganizationRoleDefinition[] = useMemo(
    () => rolesQuery.data ?? [],
    [rolesQuery.data],
  );

  const form = useForm({
    defaultValues: { roleIds: savedRoleIds },
    onSubmit: async ({ value }) => {
      setSavedRoleIds(value.roleIds);
      setIsEditing(false);
      onStatusChange('Faculty roles updated.', null);
    },
  });

  useEffect(() => {
    if (!isEditing) {
      form.setFieldValue('roleIds', savedRoleIds);
    }
  }, [savedRoleIds, isEditing, form]);

  const isDirty = useCallback(() => {
    const a = [...form.state.values.roleIds].sort().join(',');
    const b = [...savedRoleIds].sort().join(',');
    return a !== b;
  }, [form, savedRoleIds]);

  const saveIfDirty = useCallback(async (): Promise<boolean> => {
    if (!isDirty()) return true;
    setSavedRoleIds(form.state.values.roleIds);
    setIsEditing(false);
    return true;
  }, [form, isDirty]);

  useEffect(() => {
    registerField('hiringRoles', { isDirty, save: saveIfDirty });
    return () => registerField('hiringRoles', null);
  }, [registerField, isDirty, saveIfDirty]);

  const handleCancel = () => {
    form.setFieldValue('roleIds', savedRoleIds);
    setIsEditing(false);
  };

  const selectedRoles = useMemo(
    () => orgRoles.filter((role) => savedRoleIds.includes(role.id)),
    [orgRoles, savedRoleIds],
  );

  return (
    <MarketplaceFieldCard
      label="Target Faculty Roles"
      isEditing={isEditing}
      canEdit={canEdit}
      onStartEdit={() => setIsEditing(true)}
      onCancelEdit={handleCancel}
    >
      {isEditing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void form.handleSubmit();
          }}
          className="space-y-3"
        >
          <form.Field name="roleIds">
            {(field) => {
              const toggleRole = (roleId: string) => {
                const current = field.state.value;
                field.handleChange(
                  current.includes(roleId)
                    ? current.filter((id) => id !== roleId)
                    : [...current, roleId],
                );
              };

              if (orgRoles.length === 0) {
                return (
                  <p className="text-xs italic text-muted-foreground">
                    No custom organization roles configured yet.
                  </p>
                );
              }

              return (
                <div className="space-y-2">
                  {orgRoles.map((role) => {
                    const checked = field.state.value.includes(role.id);
                    return (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => toggleRole(role.id)}
                        className={cn(
                          'w-full rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-center justify-between gap-2',
                          checked
                            ? 'bg-primary/15 text-foreground ring-1 ring-primary/40'
                            : 'bg-background/70 text-muted-foreground hover:bg-background hover:text-foreground',
                        )}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">
                            {role.name}
                          </div>
                          {role.description ? (
                            <div className="mt-0.5 text-[11px] text-muted-foreground line-clamp-1">
                              {role.description}
                            </div>
                          ) : null}
                        </div>
                        {checked && (
                          <Check className="size-3.5 text-primary shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            }}
          </form.Field>

          <div className="flex items-center justify-end">
            <Button type="submit" size="sm" className="gap-1.5">
              <Check className="size-3.5" />
              Save
            </Button>
          </div>
        </form>
      ) : selectedRoles.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {selectedRoles.map((role) => (
            <Badge
              key={role.id}
              variant="secondary"
              className="bg-background/75 font-medium"
            >
              {role.name}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-sm italic text-muted-foreground">
          No specific faculty roles selected yet.
        </p>
      )}
    </MarketplaceFieldCard>
  );
}
