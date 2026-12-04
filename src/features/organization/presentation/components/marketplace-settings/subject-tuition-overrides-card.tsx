import { useForm } from '@tanstack/react-form';
import { Loader2, Plus, Save } from 'lucide-react';
import { useState } from 'react';
import {
  useCreateOrgSubscriptionPlanMutation,
  useUpdateOrgSubscriptionPlanMutation,
} from '@/features/billing';
import type { OrgSubscriptionPlan } from '@/shared/domain';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { Field, FieldLabel } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { MarketplaceFieldCard } from './marketplace-field-card';

interface OrgSubjectSummary {
  id: string;
  name: string;
}

interface SubjectTuitionOverridesCardProps {
  organizationId: string;
  overridePlans: OrgSubscriptionPlan[];
  subjects: OrgSubjectSummary[];
  canEdit: boolean;
  onStatusChange: (status: string | null, error: string | null) => void;
}

export function SubjectTuitionOverridesCard({
  organizationId,
  overridePlans,
  subjects,
  canEdit,
  onStatusChange,
}: SubjectTuitionOverridesCardProps) {
  const [isAdding, setIsAdding] = useState(false);
  const createMutation = useCreateOrgSubscriptionPlanMutation(organizationId);
  const updateMutation = useUpdateOrgSubscriptionPlanMutation(organizationId);

  const assignedSubjectIds = new Set(
    overridePlans
      .filter((p) => p.isActive)
      .flatMap((p) => p.subjectIds),
  );
  const availableSubjects = subjects.filter(
    (s) => !assignedSubjectIds.has(s.id),
  );
  const subjectNameMap = new Map(subjects.map((s) => [s.id, s.name]));

  const form = useForm({
    defaultValues: {
      name: '',
      currency: 'USD',
      lessonsPerWeek: 2,
      priceMajor: '160',
      subjectIds: [] as string[],
      allowOneOnOneUpgrade: true,
      oneOnOneUpgradeMajor: '40',
    },
    onSubmit: async ({ value }) => {
      if (value.subjectIds.length === 0) {
        onStatusChange(null, 'Select at least one subject for this override plan.');
        return;
      }
      const priceMinor = Math.round(Number(value.priceMajor) * 100);
      if (!Number.isFinite(priceMinor) || priceMinor <= 0) {
        onStatusChange(null, 'Enter a valid price greater than 0.');
        return;
      }

      try {
        await createMutation.mutateAsync({
          name: value.name.trim() || 'Specialized Subject Plan',
          currency: value.currency,
          billingInterval: 'monthly',
          priceAmount: priceMinor,
          lessonsPerWeek: value.lessonsPerWeek,
          appliesToAllSubjects: false,
          subjectIds: value.subjectIds,
          defaultFormat: 'group',
          allowOneOnOneUpgrade: value.allowOneOnOneUpgrade,
          oneOnOneUpgradeAmount: value.allowOneOnOneUpgrade
            ? Math.round(Number(value.oneOnOneUpgradeMajor || '0') * 100)
            : 0,
          allowExtraLessons: true,
          maxExtraLessonsPerWeek: 3,
        });
        form.reset();
        setIsAdding(false);
        onStatusChange('Subject-specific tuition plan added.', null);
      } catch (err) {
        onStatusChange(
          null,
          extractErrorMessage(err, 'Failed to save subject tuition plan.'),
        );
      }
    },
  });

  const handleToggleActive = async (plan: OrgSubscriptionPlan) => {
    try {
      await updateMutation.mutateAsync({
        planId: plan.id,
        payload: { isActive: !plan.isActive },
      });
      onStatusChange(
        plan.isActive ? 'Subject plan paused.' : 'Subject plan reactivated.',
        null,
      );
    } catch (err) {
      onStatusChange(
        null,
        extractErrorMessage(err, 'Failed to update subject tuition plan.'),
      );
    }
  };

  return (
    <MarketplaceFieldCard
      label="Subject-Specific Overrides (Optional)"
      isEditing={isAdding}
      canEdit={canEdit && availableSubjects.length > 0}
      isSaving={createMutation.isPending}
      onStartEdit={() => setIsAdding(true)}
      onCancelEdit={() => {
        form.reset();
        setIsAdding(false);
      }}
      statusBadge={
        <Badge variant="outline" className="text-[10px]">
          {overridePlans.filter((p) => p.isActive).length} active
        </Badge>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Override the default price for specialized subjects (e.g. Coding,
          Robotics, or Exam Prep). Any subject without an override automatically
          uses your Default Tuition Plan.
        </p>

        {overridePlans.length > 0 ? (
          <div className="space-y-2.5">
            {overridePlans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-xl bg-background/70 border border-border/50 p-3.5 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-foreground">{plan.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {plan.formattedPrice} / {plan.billingInterval} ·{' '}
                      {plan.lessonsPerWeek}/week ({plan.formattedPricePerLesson}/lesson)
                    </p>
                  </div>
                  {canEdit ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 text-[11px]"
                      disabled={updateMutation.isPending}
                      onClick={() => void handleToggleActive(plan)}
                    >
                      {plan.isActive ? 'Pause' : 'Activate'}
                    </Button>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {plan.subjectIds.map((sid) => (
                    <Badge key={sid} variant="secondary" className="text-[10px]">
                      {subjectNameMap.get(sid) ?? sid}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs italic text-muted-foreground">
            No subject overrides configured — all subjects use your Default Plan.
          </p>
        )}

        {isAdding ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void form.handleSubmit();
            }}
            className="space-y-3 rounded-xl border border-border/60 bg-background/80 p-4"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <form.Field name="name">
                {(field) => (
                  <Field>
                    <FieldLabel className="text-xs">Plan Name</FieldLabel>
                    <Input
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      placeholder="e.g. Coding & Robotics"
                      className="h-9 text-xs"
                    />
                  </Field>
                )}
              </form.Field>

              <div className="grid grid-cols-2 gap-2">
                <form.Field name="lessonsPerWeek">
                  {(field) => (
                    <Field>
                      <FieldLabel className="text-xs">Lessons/Wk</FieldLabel>
                      <Input
                        type="number"
                        min={1}
                        max={7}
                        value={field.state.value}
                        onChange={(e) =>
                          field.handleChange(
                            Math.max(1, Number(e.target.value) || 1),
                          )
                        }
                        className="h-9 text-xs"
                      />
                    </Field>
                  )}
                </form.Field>

                <form.Field name="priceMajor">
                  {(field) => (
                    <Field>
                      <FieldLabel className="text-xs">Monthly Price</FieldLabel>
                      <Input
                        type="number"
                        min={1}
                        step="0.01"
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </Field>
                  )}
                </form.Field>
              </div>
            </div>

            <form.Field name="subjectIds">
              {(field) => (
                <Field>
                  <FieldLabel className="text-xs">Select Subjects</FieldLabel>
                  <div className="grid grid-cols-2 gap-2 pt-1 max-h-36 overflow-y-auto">
                    {availableSubjects.map((subject) => {
                      const checked = field.state.value.includes(subject.id);
                      return (
                        <label
                          key={subject.id}
                          className="inline-flex items-center gap-2 text-xs cursor-pointer"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(next) => {
                              if (next) {
                                field.handleChange([
                                  ...field.state.value,
                                  subject.id,
                                ]);
                              } else {
                                field.handleChange(
                                  field.state.value.filter(
                                    (id) => id !== subject.id,
                                  ),
                                );
                              }
                            }}
                          />
                          <span className="truncate">{subject.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </Field>
              )}
            </form.Field>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="submit"
                size="sm"
                disabled={createMutation.isPending}
                className="h-8 text-xs gap-1.5"
              >
                {createMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Save className="size-3.5" />
                )}
                <span>Save Subject Plan</span>
              </Button>
            </div>
          </form>
        ) : canEdit && availableSubjects.length > 0 ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 text-xs gap-1.5"
            onClick={() => setIsAdding(true)}
          >
            <Plus className="size-3.5" />
            <span>Add Subject Override Plan</span>
          </Button>
        ) : null}
      </div>
    </MarketplaceFieldCard>
  );
}
