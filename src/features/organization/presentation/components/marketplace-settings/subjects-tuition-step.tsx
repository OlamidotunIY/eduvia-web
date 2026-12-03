import { useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, BookOpen, CreditCard } from 'lucide-react';
import { useEffect } from 'react';
import { z } from 'zod';
import {
  useCreateOrgSubscriptionPlanMutation,
  useOrgSubscriptionPlansQuery,
} from '@/features/billing';
import { usePlatformSubjectsTaxonomyQuery } from '@/features/curriculum';
import {
  useCreateSubjectMutation,
  useOrganizationSubjectsQuery,
} from '@/features/subject';
import type { OrganizationSubjectRecord } from '@/shared/domain';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Field, FieldError, FieldLabel } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { TEACHER_APPLICATION_SETTINGS_QUERY_KEY } from '../../../application';

interface SubjectsTuitionStepProps {
  organizationId: string;
  activePlansCount: number;
  step2Complete: boolean;
  onStatusChange: (status: string | null, error: string | null) => void;
  onBack: () => void;
  onContinue: () => void;
}

const subjectSchema = z
  .object({
    platformSubjectId: z.string(),
    customSubjectName: z.string(),
  })
  .refine(
    (data) =>
      Boolean(data.customSubjectName.trim() || data.platformSubjectId.trim()),
    {
      message: 'Choose a platform subject or enter a subject name.',
      path: ['customSubjectName'],
    },
  );

const planSchema = z.object({
  subjectId: z.string().min(1, 'Add or select an academy subject first.'),
  name: z.string().trim().min(2, 'Enter a clear tuition plan name.'),
  currency: z.string().trim().min(3, 'Enter a 3-letter currency code.'),
  priceAmount: z
    .string()
    .refine(
      (v) => Number.isFinite(Number(v)) && Number(v) > 0,
      'Enter a valid positive tuition price.',
    ),
  billingInterval: z.enum(['monthly', 'quarterly', 'annually']),
  lessonsPerInterval: z
    .string()
    .refine(
      (v) => Number.isFinite(Number(v)) && Number(v) >= 1,
      'Lessons per billing cycle must be at least 1.',
    ),
  description: z.string(),
});

export function SubjectsTuitionStep({
  organizationId,
  activePlansCount,
  step2Complete,
  onStatusChange,
  onBack,
  onContinue,
}: SubjectsTuitionStepProps) {
  const queryClient = useQueryClient();
  const taxonomyQuery = usePlatformSubjectsTaxonomyQuery();
  const subjectsQuery = useOrganizationSubjectsQuery(organizationId);
  const plansQuery = useOrgSubscriptionPlansQuery(organizationId, true);
  const createSubjectMutation = useCreateSubjectMutation(organizationId);
  const createPlanMutation =
    useCreateOrgSubscriptionPlanMutation(organizationId);

  const activeSubjects: OrganizationSubjectRecord[] = (
    subjectsQuery.data ?? []
  ).filter((s) => s.isActive);
  const orgPlans = plansQuery.data ?? [];

  const subjectForm = useForm({
    defaultValues: {
      platformSubjectId: '',
      customSubjectName: '',
    },
    validators: {
      onSubmit: subjectSchema,
    },
    onSubmit: async ({ value, formApi }) => {
      onStatusChange(null, null);
      const catalogMatch = (taxonomyQuery.data ?? []).find(
        (s) => s.id === value.platformSubjectId,
      );
      const finalName =
        value.customSubjectName.trim() || catalogMatch?.name || '';

      createSubjectMutation.mutate(
        {
          name: finalName,
          platformSubjectId: catalogMatch?.id,
          description: catalogMatch?.description ?? undefined,
        },
        {
          onSuccess: () => {
            formApi.reset();
            void queryClient.invalidateQueries({
              queryKey: [TEACHER_APPLICATION_SETTINGS_QUERY_KEY, organizationId],
            });
            onStatusChange(`Added subject "${finalName}" to your academy.`, null);
          },
          onError: (err) => {
            onStatusChange(
              null,
              extractErrorMessage(err, 'Could not create subject.'),
            );
          },
        },
      );
    },
  });

  const planForm = useForm({
    defaultValues: {
      subjectId: activeSubjects[0]?.id ?? '',
      name: '',
      currency: 'NGN',
      priceAmount: '25000',
      billingInterval: 'monthly' as 'monthly' | 'quarterly' | 'annually',
      lessonsPerInterval: '8',
      description: '',
    },
    validators: {
      onSubmit: planSchema,
    },
    onSubmit: async ({ value, formApi }) => {
      onStatusChange(null, null);
      createPlanMutation.mutate(
        {
          subjectId: value.subjectId,
          name: value.name.trim(),
          description: value.description.trim() || undefined,
          priceAmount: Math.round(Number(value.priceAmount)),
          currency: value.currency.trim().toUpperCase() || 'NGN',
          billingInterval: value.billingInterval,
          lessonsPerInterval: Math.round(Number(value.lessonsPerInterval)),
        },
        {
          onSuccess: () => {
            formApi.setFieldValue('name', '');
            formApi.setFieldValue('description', '');
            void queryClient.invalidateQueries({
              queryKey: [TEACHER_APPLICATION_SETTINGS_QUERY_KEY, organizationId],
            });
            onStatusChange(
              'Tuition plan published! You can now proceed to Step 3.',
              null,
            );
          },
          onError: (err) => {
            onStatusChange(
              null,
              extractErrorMessage(err, 'Could not create tuition plan.'),
            );
          },
        },
      );
    },
  });

  useEffect(() => {
    if (!planForm.state.values.subjectId && activeSubjects.length > 0) {
      planForm.setFieldValue('subjectId', activeSubjects[0]!.id);
    }
  }, [activeSubjects, planForm]);

  return (
    <div className="space-y-5 rounded-xl border border-border/70 bg-card/40 p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CreditCard className="size-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">
            Step 2 · Available Subjects &amp; Tuition Plans ({activePlansCount})
          </h3>
        </div>
        <Badge variant={step2Complete ? 'default' : 'outline'}>
          {step2Complete ? 'Completed' : 'At least 1 plan required'}
        </Badge>
      </div>

      {orgPlans.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {orgPlans.map((plan) => {
            const subName =
              activeSubjects.find((s) => s.id === plan.subjectId)?.name ??
              'Subject';
            return (
              <div
                key={plan.id}
                className="rounded-lg border border-border/70 bg-background p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground">
                    {plan.name}
                  </span>
                  <Badge variant="outline" className="text-[10px]">
                    {subName}
                  </Badge>
                </div>
                <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                  {plan.formattedPrice} / {plan.billingInterval}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {plan.lessonsPerInterval} lessons per {plan.billingInterval}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void subjectForm.handleSubmit();
        }}
        className="rounded-lg border border-border/60 bg-background p-4 space-y-3"
      >
        <p className="text-xs font-semibold flex items-center gap-1.5">
          <BookOpen className="size-3.5 text-primary" />
          <span>Add an Academy Subject ({activeSubjects.length} active)</span>
        </p>

        <div className="grid gap-2.5 sm:grid-cols-12 items-start">
          <subjectForm.Field name="platformSubjectId">
            {(field) => (
              <div className="sm:col-span-5">
                <Select
                  value={field.state.value}
                  onValueChange={(val) => field.handleChange(val ?? '')}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Choose platform subject…" />
                  </SelectTrigger>
                  <SelectContent>
                    {(taxonomyQuery.data ?? []).map((ps) => (
                      <SelectItem key={ps.id} value={ps.id} className="text-xs">
                        {ps.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </subjectForm.Field>

          <subjectForm.Field name="customSubjectName">
            {(field) => (
              <div className="sm:col-span-5 space-y-1">
                <Input
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="Or custom subject label (optional)"
                  className="h-9 text-xs"
                />
                <FieldError errors={field.state.meta.errors} />
              </div>
            )}
          </subjectForm.Field>

          <Button
            type="submit"
            size="sm"
            variant="outline"
            disabled={createSubjectMutation.isPending}
            className="sm:col-span-2 h-9 text-xs"
          >
            {createSubjectMutation.isPending ? 'Adding…' : 'Add Subject'}
          </Button>
        </div>
      </form>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void planForm.handleSubmit();
        }}
        className="rounded-lg border border-border/60 bg-background p-4 space-y-3"
      >
        <p className="text-xs font-semibold">Create Tuition Plan</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <planForm.Field name="subjectId">
            {(field) => (
              <Field>
                <FieldLabel className="text-[11px]">Subject *</FieldLabel>
                <Select
                  value={field.state.value}
                  onValueChange={(val) => field.handleChange(val ?? '')}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeSubjects.map((sub) => (
                      <SelectItem
                        key={sub.id}
                        value={sub.id}
                        className="text-xs"
                      >
                        {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </planForm.Field>

          <planForm.Field name="name">
            {(field) => (
              <Field>
                <FieldLabel className="text-[11px]">Plan Name *</FieldLabel>
                <Input
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="e.g. Standard Monthly Cohort"
                  className="h-9 text-xs"
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </planForm.Field>

          <div className="grid grid-cols-2 gap-2">
            <planForm.Field name="currency">
              {(field) => (
                <Field>
                  <FieldLabel className="text-[11px]">Currency</FieldLabel>
                  <Input
                    name={field.name}
                    value={field.state.value}
                    maxLength={3}
                    onBlur={field.handleBlur}
                    onChange={(e) =>
                      field.handleChange(e.target.value.toUpperCase())
                    }
                    className="h-9 text-xs uppercase"
                  />
                  <FieldError errors={field.state.meta.errors} />
                </Field>
              )}
            </planForm.Field>

            <planForm.Field name="priceAmount">
              {(field) => (
                <Field>
                  <FieldLabel className="text-[11px]">Price *</FieldLabel>
                  <Input
                    name={field.name}
                    type="number"
                    min={1}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    className="h-9 text-xs"
                  />
                  <FieldError errors={field.state.meta.errors} />
                </Field>
              )}
            </planForm.Field>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <planForm.Field name="billingInterval">
              {(field) => (
                <Field>
                  <FieldLabel className="text-[11px]">
                    Billing Interval
                  </FieldLabel>
                  <Select
                    value={field.state.value}
                    onValueChange={(val) =>
                      val &&
                      field.handleChange(
                        val as 'monthly' | 'quarterly' | 'annually',
                      )
                    }
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly" className="text-xs">
                        Monthly
                      </SelectItem>
                      <SelectItem value="quarterly" className="text-xs">
                        Quarterly
                      </SelectItem>
                      <SelectItem value="annually" className="text-xs">
                        Annually
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              )}
            </planForm.Field>

            <planForm.Field name="lessonsPerInterval">
              {(field) => (
                <Field>
                  <FieldLabel className="text-[11px]">
                    Lessons / Cycle *
                  </FieldLabel>
                  <Input
                    name={field.name}
                    type="number"
                    min={1}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    className="h-9 text-xs"
                  />
                  <FieldError errors={field.state.meta.errors} />
                </Field>
              )}
            </planForm.Field>
          </div>
        </div>

        <planForm.Field name="description">
          {(field) => (
            <Input
              name={field.name}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              placeholder="Optional short summary of what's included in this plan"
              className="h-9 text-xs"
            />
          )}
        </planForm.Field>

        <div className="flex justify-end">
          <Button
            type="submit"
            size="sm"
            variant="outline"
            disabled={activeSubjects.length === 0 || createPlanMutation.isPending}
            className="h-9 px-4 text-xs font-semibold"
          >
            {createPlanMutation.isPending
              ? 'Creating Plan…'
              : 'Create Tuition Plan'}
          </Button>
        </div>
      </form>

      <div className="flex items-center justify-between pt-2 border-t border-border/50">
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
        <Button
          type="button"
          size="sm"
          disabled={!step2Complete}
          onClick={onContinue}
          className="h-9 px-5 text-xs font-semibold"
        >
          Continue
          <ArrowRight className="ml-1.5 size-3.5" />
        </Button>
      </div>
    </div>
  );
}
