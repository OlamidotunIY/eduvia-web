import { useForm } from '@tanstack/react-form';
import { ArrowLeft, BookOpen, Briefcase, Users } from 'lucide-react';
import { useEffect } from 'react';
import { useOrganizationSubjectsQuery } from '@/features/subject';
import type { OrganizationRoleDefinition } from '@/shared/domain';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  useOrganizationRolesQuery,
  useUpdateApplicationSettingsMutation,
} from '../../../application';

interface TeacherHiringStepProps {
  organizationId: string;
  slug?: string | null;
  acceptingTeachers: boolean;
  savedHiringSubjectIds: string[];
  canManageMarketplace: boolean;
  onStatusChange: (status: string | null, error: string | null) => void;
  onBack: () => void;
}

export function TeacherHiringStep({
  organizationId,
  slug,
  acceptingTeachers,
  savedHiringSubjectIds,
  canManageMarketplace,
  onStatusChange,
  onBack,
}: TeacherHiringStepProps) {
  const subjectsQuery = useOrganizationSubjectsQuery(organizationId);
  const rolesQuery = useOrganizationRolesQuery(organizationId);
  const updateSettingsMutation = useUpdateApplicationSettingsMutation(
    organizationId,
    slug,
  );

  const activeSubjects = (subjectsQuery.data ?? []).filter((s) => s.isActive);
  const orgRoles: OrganizationRoleDefinition[] = rolesQuery.data ?? [];

  const form = useForm({
    defaultValues: {
      roleIds: [] as string[],
      subjectIds: savedHiringSubjectIds,
    },
  });

  useEffect(() => {
    form.setFieldValue('subjectIds', savedHiringSubjectIds);
  }, [savedHiringSubjectIds, form]);

  const handleSaveHiringAndToggle = (enableHiring?: boolean) => {
    onStatusChange(null, null);
    const { subjectIds, roleIds } = form.state.values;
    const targetHiringState =
      enableHiring !== undefined ? enableHiring : acceptingTeachers;

    if (targetHiringState && subjectIds.length === 0) {
      onStatusChange(
        null,
        'Select at least one subject your academy is hiring teachers for.',
      );
      return;
    }
    if (targetHiringState && orgRoles.length > 0 && roleIds.length === 0) {
      onStatusChange(
        null,
        'Select at least one role your academy is hiring teachers for.',
      );
      return;
    }

    updateSettingsMutation.mutate(
      {
        acceptingTeachersFor: subjectIds,
        ...(enableHiring !== undefined
          ? { acceptingTeachers: enableHiring }
          : {}),
      },
      {
        onSuccess: (updated) => {
          onStatusChange(
            updated.acceptingTeachers
              ? `Teacher applications are now OPEN for ${updated.acceptingTeachersFor.length} subject(s).`
              : 'Hiring preferences saved (applications currently paused).',
            null,
          );
        },
        onError: (err) => {
          onStatusChange(
            null,
            extractErrorMessage(err, 'Could not update teacher hiring setup.'),
          );
        },
      },
    );
  };

  return (
    <div className="space-y-6 rounded-xl border border-border/70 bg-card/40 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="size-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">
            Teacher Hiring Setup
          </h3>
          <Badge variant="outline" className="text-[10px]">
            Optional
          </Badge>
        </div>
        <Badge
          variant="outline"
          className={
            acceptingTeachers
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : ''
          }
        >
          {acceptingTeachers ? 'Hiring Open' : 'Applications Paused'}
        </Badge>
      </div>

      <p className="text-xs text-muted-foreground">
        Only complete this optional step if you want independent teachers on
        Eduvia to apply to join your organization.
      </p>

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

          return (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Briefcase className="size-3.5 text-primary" />
                <span>Roles You Are Hiring For *</span>
              </div>
              {orgRoles.length > 0 ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {orgRoles.map((role) => {
                    const checked = field.state.value.includes(role.id);
                    return (
                      <label
                        key={role.id}
                        className={`flex items-start gap-3 rounded-lg border p-3.5 text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'border-primary bg-primary/10'
                            : 'border-border bg-background hover:bg-muted/40'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRole(role.id)}
                          className="mt-0.5 size-4 accent-primary"
                        />
                        <div className="space-y-0.5">
                          <span className="font-semibold text-foreground">
                            {role.name}
                          </span>
                          {role.description && (
                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                              {role.description}
                            </p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Default organization educator role will be used for incoming
                  applicants.
                </p>
              )}
            </div>
          );
        }}
      </form.Field>

      <form.Field name="subjectIds">
        {(field) => {
          const toggleSubject = (subjectId: string) => {
            const current = field.state.value;
            field.handleChange(
              current.includes(subjectId)
                ? current.filter((id) => id !== subjectId)
                : [...current, subjectId],
            );
          };

          return (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <BookOpen className="size-3.5 text-primary" />
                <span>Subjects You Are Hiring For *</span>
              </div>
              {activeSubjects.length > 0 ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {activeSubjects.map((subject) => {
                    const checked = field.state.value.includes(subject.id);
                    return (
                      <label
                        key={subject.id}
                        className={`flex items-start gap-3 rounded-lg border p-3.5 text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'border-primary bg-primary/10'
                            : 'border-border bg-background hover:bg-muted/40'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSubject(subject.id)}
                          className="mt-0.5 size-4 accent-primary"
                        />
                        <div className="space-y-0.5">
                          <span className="font-semibold text-foreground">
                            {subject.name}
                          </span>
                          {subject.description && (
                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                              {subject.description}
                            </p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No active subjects found yet. Add subjects in Step 2 first.
                </p>
              )}
            </div>
          );
        }}
      </form.Field>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-4">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="h-9 text-xs"
        >
          <ArrowLeft className="mr-1.5 size-3.5" />
          Back
        </Button>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={
              !canManageMarketplace || updateSettingsMutation.isPending
            }
            onClick={() => handleSaveHiringAndToggle(undefined)}
            className="h-9 text-xs font-semibold"
          >
            Save Preferences
          </Button>

          {acceptingTeachers ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={
                !canManageMarketplace || updateSettingsMutation.isPending
              }
              onClick={() => handleSaveHiringAndToggle(false)}
              className="h-9 text-xs font-semibold text-destructive border-destructive/40"
            >
              Pause Applications
            </Button>
          ) : (
            <form.Subscribe selector={(s) => s.values.subjectIds.length}>
              {(selectedCount) => (
                <Button
                  type="button"
                  size="sm"
                  disabled={
                    !canManageMarketplace ||
                    selectedCount === 0 ||
                    updateSettingsMutation.isPending
                  }
                  onClick={() => handleSaveHiringAndToggle(true)}
                  className="h-9 px-5 text-xs font-semibold"
                >
                  {updateSettingsMutation.isPending
                    ? 'Enabling…'
                    : 'Open for Teacher Hiring'}
                </Button>
              )}
            </form.Subscribe>
          )}
        </div>
      </div>
    </div>
  );
}
