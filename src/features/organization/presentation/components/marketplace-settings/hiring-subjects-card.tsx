import { useForm } from '@tanstack/react-form';
import { Check, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOrganizationSubjectsQuery } from '@/features/subject';
import { extractErrorMessage } from '@/shared/lib/errors';
import { cn } from '@/shared/lib/utils';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { useUpdateApplicationSettingsMutation } from '../../../application';
import { MarketplaceFieldCard } from './marketplace-field-card';
import type { RegisterMarketplaceField } from './types';

interface HiringSubjectsCardProps {
  organizationId: string;
  slug?: string | null;
  savedSubjectIds: string[];
  canEdit: boolean;
  registerField: RegisterMarketplaceField;
  onStatusChange: (status: string | null, error: string | null) => void;
}

export function HiringSubjectsCard({
  organizationId,
  slug,
  savedSubjectIds,
  canEdit,
  registerField,
  onStatusChange,
}: HiringSubjectsCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const subjectsQuery = useOrganizationSubjectsQuery(organizationId);
  const updateSettings = useUpdateApplicationSettingsMutation(
    organizationId,
    slug,
  );

  const activeSubjects = useMemo(
    () => (subjectsQuery.data ?? []).filter((s) => s.isActive),
    [subjectsQuery.data],
  );

  const form = useForm({
    defaultValues: { subjectIds: savedSubjectIds },
    onSubmit: async ({ value }) => {
      onStatusChange(null, null);
      try {
        await updateSettings.mutateAsync({
          acceptingTeachersFor: value.subjectIds,
        });
        setIsEditing(false);
        onStatusChange('Hiring subjects saved.', null);
      } catch (err) {
        onStatusChange(
          null,
          extractErrorMessage(err, 'Could not save hiring subjects.'),
        );
      }
    },
  });

  useEffect(() => {
    if (!isEditing) {
      form.setFieldValue('subjectIds', savedSubjectIds);
    }
  }, [savedSubjectIds, isEditing, form]);

  const isDirty = useCallback(() => {
    const a = [...form.state.values.subjectIds].sort().join(',');
    const b = [...savedSubjectIds].sort().join(',');
    return a !== b;
  }, [form, savedSubjectIds]);

  const saveIfDirty = useCallback(async (): Promise<boolean> => {
    if (!isDirty()) return true;
    try {
      await updateSettings.mutateAsync({
        acceptingTeachersFor: form.state.values.subjectIds,
      });
      setIsEditing(false);
      return true;
    } catch (err) {
      onStatusChange(
        null,
        extractErrorMessage(err, 'Could not save hiring subjects.'),
      );
      return false;
    }
  }, [form, isDirty, onStatusChange, updateSettings]);

  useEffect(() => {
    registerField('hiringSubjects', { isDirty, save: saveIfDirty });
    return () => registerField('hiringSubjects', null);
  }, [registerField, isDirty, saveIfDirty]);

  const handleCancel = () => {
    form.setFieldValue('subjectIds', savedSubjectIds);
    setIsEditing(false);
  };

  const selectedSubjects = useMemo(
    () => activeSubjects.filter((s) => savedSubjectIds.includes(s.id)),
    [activeSubjects, savedSubjectIds],
  );

  return (
    <MarketplaceFieldCard
      label="Subjects Open for Hiring"
      required
      isEditing={isEditing}
      canEdit={canEdit}
      isSaving={updateSettings.isPending}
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
          <form.Field name="subjectIds">
            {(field) => {
              const toggleSubject = (id: string) => {
                const current = field.state.value;
                field.handleChange(
                  current.includes(id)
                    ? current.filter((item) => item !== id)
                    : [...current, id],
                );
              };

              if (activeSubjects.length === 0) {
                return (
                  <p className="text-xs italic text-muted-foreground">
                    No active organization subjects yet. Add subjects first to
                    recruit educators for them.
                  </p>
                );
              }

              return (
                <div className="flex flex-wrap gap-2">
                  {activeSubjects.map((subject) => {
                    const checked = field.state.value.includes(subject.id);
                    return (
                      <button
                        key={subject.id}
                        type="button"
                        onClick={() => toggleSubject(subject.id)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                          checked
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-background/80 text-muted-foreground hover:bg-background hover:text-foreground',
                        )}
                      >
                        {checked && <Check className="size-3 shrink-0" />}
                        <span>{subject.name}</span>
                      </button>
                    );
                  })}
                </div>
              );
            }}
          </form.Field>

          <div className="flex items-center justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={updateSettings.isPending}
              className="gap-1.5"
            >
              {updateSettings.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              Save
            </Button>
          </div>
        </form>
      ) : selectedSubjects.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {selectedSubjects.map((subject) => (
            <Badge
              key={subject.id}
              variant="secondary"
              className="bg-background/75 font-medium"
            >
              {subject.name}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-sm italic text-muted-foreground">
          No subjects selected for faculty recruitment yet.
        </p>
      )}
    </MarketplaceFieldCard>
  );
}
