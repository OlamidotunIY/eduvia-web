import { useForm } from '@tanstack/react-form';
import { Loader2, Save } from 'lucide-react';
import { useState } from 'react';
import {
  useCreateOrgSubscriptionPlanMutation,
  useUpdateOrgSubscriptionPlanMutation,
} from '@/features/billing';
import type { OrgSubscriptionPlan } from '@/shared/domain';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Field, FieldLabel } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { Switch } from '@/shared/ui/switch';
import { MarketplaceFieldCard } from './marketplace-field-card';

interface DefaultTuitionPlanCardProps {
  organizationId: string;
  defaultPlan: OrgSubscriptionPlan | null;
  canEdit: boolean;
  onStatusChange: (status: string | null, error: string | null) => void;
}

const WEEKS_BY_INTERVAL = {
  monthly: 4,
  quarterly: 12,
  annually: 48,
} as const;

export function DefaultTuitionPlanCard({
  organizationId,
  defaultPlan,
  canEdit,
  onStatusChange,
}: DefaultTuitionPlanCardProps) {
  const [isEditing, setIsEditing] = useState(!defaultPlan);
  const createMutation = useCreateOrgSubscriptionPlanMutation(organizationId);
  const updateMutation = useUpdateOrgSubscriptionPlanMutation(organizationId);

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const form = useForm({
    defaultValues: {
      name: defaultPlan?.name ?? 'Standard Academy Tuition',
      currency: defaultPlan?.currency ?? 'USD',
      billingInterval: (defaultPlan?.billingInterval ?? 'monthly') as
        | 'monthly'
        | 'quarterly'
        | 'annually',
      priceMajor: defaultPlan ? (defaultPlan.priceAmount / 100).toString() : '100',
      lessonsPerWeek: defaultPlan?.lessonsPerWeek ?? 2,
      allowExtraLessons: defaultPlan?.allowExtraLessons ?? true,
      maxExtraLessonsPerWeek: defaultPlan?.maxExtraLessonsPerWeek ?? 3,
      defaultFormat: (defaultPlan?.defaultFormat ?? 'group') as
        | 'group'
        | 'one_on_one',
      allowOneOnOneUpgrade: defaultPlan?.allowOneOnOneUpgrade ?? true,
      oneOnOneUpgradeMajor: defaultPlan
        ? (defaultPlan.oneOnOneUpgradeAmount / 100).toString()
        : '30',
    },
    onSubmit: async ({ value }) => {
      const priceMinor = Math.round(Number(value.priceMajor) * 100);
      const upgradeMinor = value.allowOneOnOneUpgrade
        ? Math.round(Number(value.oneOnOneUpgradeMajor || '0') * 100)
        : 0;

      if (!Number.isFinite(priceMinor) || priceMinor <= 0) {
        onStatusChange(null, 'Enter a valid base tuition price greater than 0.');
        return;
      }

      try {
        if (defaultPlan) {
          await updateMutation.mutateAsync({
            planId: defaultPlan.id,
            payload: {
              name: value.name.trim(),
              currency: value.currency,
              billingInterval: value.billingInterval,
              priceAmount: priceMinor,
              lessonsPerWeek: value.lessonsPerWeek,
              appliesToAllSubjects: true,
              allowExtraLessons: value.allowExtraLessons,
              maxExtraLessonsPerWeek: value.maxExtraLessonsPerWeek,
              defaultFormat: value.defaultFormat,
              allowOneOnOneUpgrade: value.allowOneOnOneUpgrade,
              oneOnOneUpgradeAmount: upgradeMinor,
            },
          });
          onStatusChange('Default tuition plan updated.', null);
        } else {
          await createMutation.mutateAsync({
            name: value.name.trim(),
            currency: value.currency,
            billingInterval: value.billingInterval,
            priceAmount: priceMinor,
            lessonsPerWeek: value.lessonsPerWeek,
            appliesToAllSubjects: true,
            allowExtraLessons: value.allowExtraLessons,
            maxExtraLessonsPerWeek: value.maxExtraLessonsPerWeek,
            defaultFormat: value.defaultFormat,
            allowOneOnOneUpgrade: value.allowOneOnOneUpgrade,
            oneOnOneUpgradeAmount: upgradeMinor,
          });
          onStatusChange('Default tuition plan created.', null);
        }
        setIsEditing(false);
      } catch (err) {
        onStatusChange(
          null,
          extractErrorMessage(err, 'Failed to save default tuition plan.'),
        );
      }
    },
  });

  return (
    <MarketplaceFieldCard
      label="Default Tuition Plan (All Subjects)"
      required
      isEditing={isEditing}
      canEdit={canEdit}
      isSaving={isSaving}
      onStartEdit={() => setIsEditing(true)}
      onCancelEdit={() => {
        form.reset();
        setIsEditing(false);
      }}
      statusBadge={
        defaultPlan ? (
          <Badge className="bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px]">
            Active
          </Badge>
        ) : (
          <Badge variant="outline" className="text-[10px]">
            Not configured
          </Badge>
        )
      }
    >
      {!isEditing && defaultPlan ? (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-foreground">
                {defaultPlan.name}
              </p>
              <p className="text-muted-foreground">
                {defaultPlan.lessonsPerWeek} lessons/week ({defaultPlan.lessonsPerInterval}{' '}
                lessons / {defaultPlan.intervalLabel.toLowerCase()})
              </p>
            </div>
            <div className="text-right">
              <p className="text-base font-bold text-foreground">
                {defaultPlan.formattedPrice}
                <span className="text-[11px] font-normal text-muted-foreground">
                  {' '}
                  / {defaultPlan.billingInterval}
                </span>
              </p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                Auto rate: {defaultPlan.formattedPricePerLesson} / lesson
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-muted-foreground">
            <span className="rounded-md bg-background/70 px-2.5 py-1 border border-border/50">
              Format:{' '}
              <strong className="text-foreground">
                {defaultPlan.defaultFormat === 'one_on_one'
                  ? 'Private 1-on-1'
                  : 'Group Classroom'}
              </strong>
            </span>
            {defaultPlan.allowOneOnOneUpgrade &&
            defaultPlan.defaultFormat !== 'one_on_one' ? (
              <span className="rounded-md bg-background/70 px-2.5 py-1 border border-border/50">
                1-on-1 Upgrade:{' '}
                <strong className="text-foreground">
                  +{defaultPlan.currency}{' '}
                  {(defaultPlan.oneOnOneUpgradeAmount / 100).toFixed(2)}
                </strong>
              </span>
            ) : null}
            {defaultPlan.allowExtraLessons ? (
              <span className="rounded-md bg-background/70 px-2.5 py-1 border border-border/50">
                Extra weekly lessons: up to{' '}
                <strong className="text-foreground">
                  +{defaultPlan.maxExtraLessonsPerWeek}/week
                </strong>
              </span>
            ) : null}
          </div>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
          className="space-y-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <form.Field name="name">
              {(field) => (
                <Field>
                  <FieldLabel className="text-xs">Plan Name</FieldLabel>
                  <Input
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="Standard Academy Tuition"
                    className="h-9 text-xs"
                  />
                </Field>
              )}
            </form.Field>

            <div className="grid grid-cols-2 gap-2">
              <form.Field name="currency">
                {(field) => (
                  <Field>
                    <FieldLabel className="text-xs">Currency</FieldLabel>
                    <Select
                      value={field.state.value}
                      onValueChange={(val) => field.handleChange(val ?? 'USD')}
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="GBP">GBP</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="NGN">NGN</SelectItem>
                        <SelectItem value="CAD">CAD</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              </form.Field>

              <form.Field name="billingInterval">
                {(field) => (
                  <Field>
                    <FieldLabel className="text-xs">Billing Cycle</FieldLabel>
                    <Select
                      value={field.state.value}
                      onValueChange={(val) =>
                        field.handleChange(
                          (val as 'monthly' | 'quarterly' | 'annually') ??
                            'monthly',
                        )
                      }
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="annually">Annually</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              </form.Field>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <form.Field name="lessonsPerWeek">
              {(field) => (
                <Field>
                  <FieldLabel className="text-xs">
                    Base Lessons / Week
                  </FieldLabel>
                  <Input
                    type="number"
                    min={1}
                    max={7}
                    value={field.state.value}
                    onChange={(e) =>
                      field.handleChange(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="h-9 text-xs"
                  />
                </Field>
              )}
            </form.Field>

            <form.Field name="priceMajor">
              {(field) => (
                <Field>
                  <FieldLabel className="text-xs">Base Price</FieldLabel>
                  <Input
                    type="number"
                    min={1}
                    step="0.01"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="100"
                    className="h-9 text-xs"
                  />
                </Field>
              )}
            </form.Field>
          </div>

          <form.Subscribe selector={(s) => s.values}>
            {(vals) => {
              const weeks = WEEKS_BY_INTERVAL[vals.billingInterval] ?? 4;
              const baseLessons = Math.max(1, vals.lessonsPerWeek) * weeks;
              const basePrice = Number(vals.priceMajor) || 0;
              const perLesson = baseLessons > 0 ? basePrice / baseLessons : 0;
              const plusOneWeekCost = perLesson * weeks;

              return (
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 text-[11px] text-emerald-800 dark:text-emerald-200">
                  Auto rate:{' '}
                  <strong>
                    {vals.currency} {perLesson.toFixed(2)} / lesson
                  </strong>{' '}
                  ({baseLessons} lessons / {vals.billingInterval}) · Adding{' '}
                  <strong>+1 lesson/week (+{weeks} lessons)</strong> adds{' '}
                  <strong>
                    +{vals.currency} {plusOneWeekCost.toFixed(2)}
                  </strong>
                </div>
              );
            }}
          </form.Subscribe>

          <div className="grid gap-3 sm:grid-cols-2">
            <form.Field name="defaultFormat">
              {(field) => (
                <Field>
                  <FieldLabel className="text-xs">Default Format</FieldLabel>
                  <Select
                    value={field.state.value}
                    onValueChange={(val) =>
                      field.handleChange(
                        (val as 'group' | 'one_on_one') ?? 'group',
                      )
                    }
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="group">Group Classroom</SelectItem>
                      <SelectItem value="one_on_one">Private 1-on-1</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              )}
            </form.Field>

            <form.Field name="maxExtraLessonsPerWeek">
              {(field) => (
                <Field>
                  <FieldLabel className="text-xs">
                    Max Extra Lessons / Week
                  </FieldLabel>
                  <Input
                    type="number"
                    min={0}
                    max={5}
                    value={field.state.value}
                    onChange={(e) =>
                      field.handleChange(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="h-9 text-xs"
                  />
                </Field>
              )}
            </form.Field>
          </div>

          <form.Subscribe selector={(s) => s.values.defaultFormat}>
            {(defaultFormat) =>
              defaultFormat === 'group' ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-background/70 px-3 py-2.5 border border-border/50">
                  <form.Field name="allowOneOnOneUpgrade">
                    {(field) => (
                      <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                        <Switch
                          checked={field.state.value}
                          onCheckedChange={(checked) =>
                            field.handleChange(checked)
                          }
                        />
                        <span>Allow Private 1-on-1 Upgrade</span>
                      </label>
                    )}
                  </form.Field>

                  <form.Subscribe selector={(s) => s.values.allowOneOnOneUpgrade}>
                    {(allowUpgrade) =>
                      allowUpgrade ? (
                        <form.Field name="oneOnOneUpgradeMajor">
                          {(field) => (
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-muted-foreground">
                                +
                              </span>
                              <Input
                                type="number"
                                min={0}
                                step="0.01"
                                value={field.state.value}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                className="h-8 w-24 text-xs"
                              />
                            </div>
                          )}
                        </form.Field>
                      ) : null
                    }
                  </form.Subscribe>
                </div>
              ) : null
            }
          </form.Subscribe>

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              size="sm"
              disabled={!canEdit || isSaving}
              className="h-8 text-xs gap-1.5"
            >
              {isSaving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              <span>Save Default Plan</span>
            </Button>
          </div>
        </form>
      )}
    </MarketplaceFieldCard>
  );
}
