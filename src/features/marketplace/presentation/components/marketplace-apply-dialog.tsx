import { useForm } from '@tanstack/react-form';
import { BookOpen, Building2, CheckCircle2, GraduationCap } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { z } from 'zod';
import type { ReceiveTeacherApplicationDto } from '@/shared/api/generated';
import type {
  MarketplaceOrganization,
  MarketplaceOrganizationDetail,
} from '@/shared/domain';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Field, FieldError, FieldLabel } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Skeleton } from '@/shared/ui/skeleton';
import { Textarea } from '@/shared/ui/textarea';
import { useMarketplaceOrganizationSubjectsQuery } from '../../application';

type ApplicableOrganization =
  | MarketplaceOrganization
  | MarketplaceOrganizationDetail;

interface MarketplaceApplyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organization: ApplicableOrganization | null;
  isSubmitting?: boolean;
  error?: unknown;
  onSubmit: (
    organizationId: string,
    input: ReceiveTeacherApplicationDto,
  ) => void;
}

const applySchema = z.object({
  appliedSubjects: z
    .array(z.string())
    .min(1, 'Select at least one subject you want to teach.'),
  qualifications: z.string(),
  coverLetter: z.string(),
});

export function MarketplaceApplyDialog({
  open,
  onOpenChange,
  organization,
  isSubmitting = false,
  error,
  onSubmit,
}: MarketplaceApplyDialogProps) {
  const subjectsQuery = useMarketplaceOrganizationSubjectsQuery(
    organization?.id,
    open && Boolean(organization),
  );

  const availableSubjects = useMemo(() => {
    const raw =
      subjectsQuery.data && subjectsQuery.data.length > 0
        ? subjectsQuery.data
        : (organization?.subjects ?? []);

    const hiringIds = organization?.acceptingTeachersFor ?? [];
    if (hiringIds.length === 0) return raw;

    const matching = raw.filter(
      (s) => hiringIds.includes(s.id) || hiringIds.includes(s.name),
    );
    return matching.length > 0 ? matching : raw;
  }, [
    subjectsQuery.data,
    organization?.subjects,
    organization?.acceptingTeachersFor,
  ]);

  const form = useForm({
    defaultValues: {
      appliedSubjects: [] as string[],
      qualifications: '',
      coverLetter: '',
    },
    validators: {
      onSubmit: applySchema,
    },
    onSubmit: async ({ value }) => {
      if (!organization) return;
      onSubmit(organization.id, {
        appliedSubjects: value.appliedSubjects,
        qualifications: value.qualifications.trim() || undefined,
        coverLetter: value.coverLetter.trim() || undefined,
      });
    },
  });

  useEffect(() => {
    if (open) {
      form.reset();
    }
  }, [open, organization?.id, form]);

  if (!organization) return null;

  const initials = organization.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto bg-card border-border/80">
        <DialogHeader className="gap-2 pb-2 border-b border-border/60">
          <div className="flex items-center gap-3">
            <Avatar className="size-10 rounded-lg border border-border/70">
              {organization.logoUrl && (
                <AvatarImage
                  src={organization.logoUrl}
                  alt={organization.name}
                />
              )}
              <AvatarFallback className="rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-semibold">
                {initials || <Building2 className="size-4" />}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-bold tracking-tight font-serif truncate">
                Apply to {organization.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Submit the subjects you can teach and your credentials for
                review.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
          className="space-y-4 pt-1"
        >
          {Boolean(error) && (
            <Alert variant="destructive">
              <AlertDescription>
                {extractErrorMessage(
                  error,
                  'Could not submit your application. Please try again.',
                )}
              </AlertDescription>
            </Alert>
          )}

          {!organization.acceptingTeachers && (
            <Alert>
              <AlertDescription className="text-xs">
                This academy currently has applications paused and may not review
                new submissions right away.
              </AlertDescription>
            </Alert>
          )}

          <form.Field name="appliedSubjects">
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
                <Field>
                  <div className="flex items-center justify-between gap-2">
                    <FieldLabel className="text-xs font-medium flex items-center gap-1.5">
                      <BookOpen className="size-3.5 text-emerald-500" />
                      Subjects you are applying to teach
                    </FieldLabel>
                    <Badge variant="outline" className="text-[11px]">
                      {field.state.value.length} selected
                    </Badge>
                  </div>

                  {subjectsQuery.isLoading ? (
                    <div className="space-y-2 rounded-lg border border-border/60 p-3">
                      <Skeleton className="h-5 w-40" />
                      <Skeleton className="h-5 w-52" />
                    </div>
                  ) : availableSubjects.length === 0 ? (
                    <p className="rounded-lg border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
                      This academy has not published open subject tracks yet.
                    </p>
                  ) : (
                    <div className="max-h-44 overflow-y-auto rounded-lg border border-border/70 bg-background/50 divide-y divide-border/50">
                      {availableSubjects.map((subject) => {
                        const checked = field.state.value.includes(subject.id);
                        return (
                          <label
                            key={subject.id}
                            className="flex items-start gap-3 px-3 py-2.5 cursor-pointer hover:bg-muted/30 transition-colors"
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => toggleSubject(subject.id)}
                              className="mt-0.5"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium text-foreground">
                                {subject.name}
                              </p>
                              {subject.description && (
                                <p className="text-[11px] text-muted-foreground line-clamp-1">
                                  {subject.description}
                                </p>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  <FieldError errors={field.state.meta.errors} />
                </Field>
              );
            }}
          </form.Field>

          <form.Field name="qualifications">
            {(field) => (
              <Field>
                <FieldLabel className="text-xs font-medium flex items-center gap-1.5">
                  <GraduationCap className="size-3.5 text-emerald-500" />
                  Qualifications &amp; credentials
                </FieldLabel>
                <Input
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="e.g. B.Sc. Mathematics, 6 years GCSE & A-Level tutoring"
                  className="text-xs sm:text-sm"
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>

          <form.Field name="coverLetter">
            {(field) => (
              <Field>
                <FieldLabel className="text-xs font-medium">
                  Teaching pitch / cover note (optional)
                </FieldLabel>
                <Textarea
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  rows={4}
                  placeholder="Share your teaching approach, exam prep results, or weekly availability."
                  className="text-xs sm:text-sm resize-none"
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>

          <DialogFooter className="pt-3 border-t border-border/60 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting || availableSubjects.length === 0}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
            >
              <CheckCircle2 className="size-3.5" />
              {isSubmitting ? 'Submitting...' : 'Submit application'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
