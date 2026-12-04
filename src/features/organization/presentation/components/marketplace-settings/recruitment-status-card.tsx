import { useForm } from '@tanstack/react-form';
import { Check, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/lib/utils';
import { useUpdateApplicationSettingsMutation } from '../../../application';
import { MarketplaceFieldCard } from './marketplace-field-card';
import type { RegisterMarketplaceField } from './types';

interface RecruitmentStatusCardProps {
  organizationId: string;
  slug?: string | null;
  acceptingTeachers: boolean;
  savedHiringSubjectIds: string[];
  canEdit: boolean;
  registerField: RegisterMarketplaceField;
  onStatusChange: (status: string | null, error: string | null) => void;
}

export function RecruitmentStatusCard({
  organizationId,
  slug,
  acceptingTeachers,
  savedHiringSubjectIds,
  canEdit,
  registerField,
  onStatusChange,
}: RecruitmentStatusCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const updateSettings = useUpdateApplicationSettingsMutation(
    organizationId,
    slug,
  );

  const form = useForm({
    defaultValues: { acceptingTeachers },
    onSubmit: async ({ value }) => {
      onStatusChange(null, null);
      if (value.acceptingTeachers && savedHiringSubjectIds.length === 0) {
        onStatusChange(
          null,
          'Select and save at least one hiring subject before opening faculty recruitment.',
        );
        return;
      }
      try {
        await updateSettings.mutateAsync({
          acceptingTeachers: value.acceptingTeachers,
          acceptingTeachersFor: savedHiringSubjectIds,
        });
        setIsEditing(false);
        onStatusChange(
          value.acceptingTeachers
            ? 'Faculty recruitment is now open.'
            : 'Faculty recruitment is now paused.',
          null,
        );
      } catch (err) {
        onStatusChange(
          null,
          extractErrorMessage(err, 'Could not update recruitment status.'),
        );
      }
    },
  });

  useEffect(() => {
    if (!isEditing) {
      form.setFieldValue('acceptingTeachers', acceptingTeachers);
    }
  }, [acceptingTeachers, isEditing, form]);

  const isDirty = useCallback(() => {
    return form.state.values.acceptingTeachers !== acceptingTeachers;
  }, [form, acceptingTeachers]);

  const saveIfDirty = useCallback(async (): Promise<boolean> => {
    if (!isDirty()) return true;
    const target = form.state.values.acceptingTeachers;
    if (target && savedHiringSubjectIds.length === 0) {
      setIsEditing(true);
      onStatusChange(
        null,
        'Select and save at least one hiring subject before opening faculty recruitment.',
      );
      return false;
    }
    try {
      await updateSettings.mutateAsync({
        acceptingTeachers: target,
        acceptingTeachersFor: savedHiringSubjectIds,
      });
      setIsEditing(false);
      return true;
    } catch (err) {
      onStatusChange(
        null,
        extractErrorMessage(err, 'Could not update recruitment status.'),
      );
      return false;
    }
  }, [
    form,
    isDirty,
    onStatusChange,
    savedHiringSubjectIds,
    updateSettings,
  ]);

  useEffect(() => {
    registerField('acceptingTeachers', { isDirty, save: saveIfDirty });
    return () => registerField('acceptingTeachers', null);
  }, [registerField, isDirty, saveIfDirty]);

  const handleCancel = () => {
    form.setFieldValue('acceptingTeachers', acceptingTeachers);
    setIsEditing(false);
  };

  return (
    <MarketplaceFieldCard
      label="Recruitment Status"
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
          <form.Field name="acceptingTeachers">
            {(field) => (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => field.handleChange(true)}
                  className={cn(
                    'rounded-xl px-3.5 py-3 text-left transition-colors cursor-pointer',
                    field.state.value
                      ? 'bg-emerald-500/15 text-foreground ring-1 ring-emerald-500/40'
                      : 'bg-background/70 text-muted-foreground hover:bg-background',
                  )}
                >
                  <div className="text-xs font-semibold">Open for Applications</div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    Educators can apply from the marketplace
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => field.handleChange(false)}
                  className={cn(
                    'rounded-xl px-3.5 py-3 text-left transition-colors cursor-pointer',
                    !field.state.value
                      ? 'bg-background text-foreground ring-1 ring-border'
                      : 'bg-background/70 text-muted-foreground hover:bg-background',
                  )}
                >
                  <div className="text-xs font-semibold">Paused</div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    Not accepting new educator applications
                  </div>
                </button>
              </div>
            )}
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
      ) : (
        <div className="flex items-center gap-2.5">
          <Badge
            variant="outline"
            className={
              acceptingTeachers
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-border/70 bg-background/60 text-muted-foreground'
            }
          >
            {acceptingTeachers ? 'Hiring Open' : 'Applications Paused'}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {acceptingTeachers
              ? 'Educators can discover and apply to your organization.'
              : 'Click edit to open educator applications.'}
          </span>
        </div>
      )}
    </MarketplaceFieldCard>
  );
}
