import { useForm } from '@tanstack/react-form';
import {
  ArrowRight,
  ImagePlus,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import type { OrganizationFaqItemDto } from '@/shared/api/generated';
import type { OrganizationPublicProfile } from '@/shared/domain';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Field, FieldError, FieldLabel } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Textarea } from '@/shared/ui/textarea';
import { useUpdateOrganizationProfileMutation } from '../../../application';
import {
  MIN_COVER_HEIGHT,
  MIN_COVER_WIDTH,
  TARGET_COVER_HEIGHT,
  TARGET_COVER_WIDTH,
  processShowcaseImage,
} from './cover-image-utils';

interface IdentityCoverStepProps {
  organizationId: string;
  slug?: string | null;
  activeOrgName: string;
  profile?: OrganizationPublicProfile | null;
  step1Complete: boolean;
  canUpdateProfile: boolean;
  onStatusChange: (status: string | null, error: string | null) => void;
  onComplete: () => void;
  onNextStep: () => void;
}

const identitySchema = z.object({
  name: z.string().trim().min(2, 'Academy name must be at least 2 characters.'),
  country: z.string(),
  description: z
    .string()
    .trim()
    .min(
      20,
      'Please write an academy description of at least 20 characters explaining what your academy teaches.',
    ),
  coverImageUrl: z
    .string()
    .min(
      1,
      `Please upload a landscape showcase image (min ${MIN_COVER_WIDTH}×${MIN_COVER_HEIGHT}px).`,
    ),
  contactEmail: z.string(),
  websiteUrl: z.string(),
  marketplaceFaqs: z.array(
    z.object({
      question: z.string(),
      answer: z.string(),
    }),
  ),
  newFaqQuestion: z.string(),
  newFaqAnswer: z.string(),
});

export function IdentityCoverStep({
  organizationId,
  slug,
  activeOrgName,
  profile,
  step1Complete,
  canUpdateProfile,
  onStatusChange,
  onComplete,
  onNextStep,
}: IdentityCoverStepProps) {
  const updateProfileMutation = useUpdateOrganizationProfileMutation(
    organizationId,
    slug,
  );
  const [imageMetaNote, setImageMetaNote] = useState<string | null>(null);

  const form = useForm({
    defaultValues: {
      name: profile?.name ?? activeOrgName ?? '',
      country: profile?.country ?? 'NG',
      description: profile?.description ?? '',
      coverImageUrl: profile?.coverImageUrl ?? '',
      contactEmail: profile?.contactEmail ?? '',
      websiteUrl: profile?.websiteUrl ?? '',
      marketplaceFaqs: (profile?.marketplaceFaqs ??
        []) as OrganizationFaqItemDto[],
      newFaqQuestion: '',
      newFaqAnswer: '',
    },
    validators: {
      onSubmit: identitySchema,
    },
    onSubmit: async ({ value }) => {
      onStatusChange(null, null);
      updateProfileMutation.mutate(
        {
          name: value.name.trim(),
          description: value.description.trim(),
          coverImageUrl: value.coverImageUrl,
          marketplaceFaqs: value.marketplaceFaqs,
          websiteUrl: value.websiteUrl.trim() || undefined,
          contactEmail: value.contactEmail.trim() || undefined,
          country: value.country.trim().toUpperCase() || undefined,
        },
        {
          onSuccess: () => {
            setImageMetaNote(null);
            onStatusChange('Step 1 completed.', null);
            onComplete();
          },
          onError: (err) => {
            onStatusChange(
              null,
              extractErrorMessage(err, 'Could not save academy profile.'),
            );
          },
        },
      );
    },
  });

  useEffect(() => {
    if (!profile) return;
    form.setFieldValue('name', profile.name ?? activeOrgName ?? '');
    form.setFieldValue('country', profile.country ?? 'NG');
    form.setFieldValue('description', profile.description ?? '');
    form.setFieldValue('coverImageUrl', profile.coverImageUrl ?? '');
    form.setFieldValue('contactEmail', profile.contactEmail ?? '');
    form.setFieldValue('websiteUrl', profile.websiteUrl ?? '');
    form.setFieldValue('marketplaceFaqs', profile.marketplaceFaqs ?? []);
  }, [profile, activeOrgName, form]);

  const handleImageSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    onStatusChange(null, null);
    try {
      const processed = await processShowcaseImage(file);
      form.setFieldValue('coverImageUrl', processed.dataUrl);
      setImageMetaNote(
        `Verified ${processed.sourceWidth}×${processed.sourceHeight}px → optimized ${TARGET_COVER_WIDTH}×${TARGET_COVER_HEIGHT}px (16:9). Save below to continue.`,
      );
    } catch (err) {
      onStatusChange(
        null,
        err instanceof Error ? err.message : 'Invalid cover image.',
      );
    }
  };

  const handleAddFaq = () => {
    const q = form.state.values.newFaqQuestion.trim();
    const a = form.state.values.newFaqAnswer.trim();
    if (!q || !a) return;
    form.setFieldValue('marketplaceFaqs', [
      ...form.state.values.marketplaceFaqs,
      { question: q, answer: a },
    ]);
    form.setFieldValue('newFaqQuestion', '');
    form.setFieldValue('newFaqAnswer', '');
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
      className="space-y-5 rounded-xl border border-border/70 bg-card/40 p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">
            Step 1 · Academy Identity &amp; Showcase Cover Image
          </h3>
        </div>
        <Badge variant={step1Complete ? 'default' : 'outline'}>
          {step1Complete ? 'Completed' : 'Required'}
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <form.Field name="name">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="mp-name" className="text-xs">
                Organization Name *
              </FieldLabel>
              <Input
                id="mp-name"
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                disabled={!canUpdateProfile}
                className="h-9 text-sm"
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>

        <form.Field name="country">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="mp-country" className="text-xs">
                Country Code (2-letter)
              </FieldLabel>
              <Input
                id="mp-country"
                name={field.name}
                maxLength={2}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) =>
                  field.handleChange(e.target.value.toUpperCase())
                }
                disabled={!canUpdateProfile}
                className="h-9 text-sm uppercase"
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>
      </div>

      <form.Field name="description">
        {(field) => (
          <Field>
            <FieldLabel htmlFor="mp-desc" className="text-xs">
              What Your Organization Does * (min 20 characters)
            </FieldLabel>
            <Textarea
              id="mp-desc"
              name={field.name}
              rows={4}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              disabled={!canUpdateProfile}
              placeholder="Explain your academy's teaching methodology, subjects taught, typical class sizes, and student outcomes..."
              className="text-sm resize-none"
            />
            <FieldError errors={field.state.meta.errors} />
          </Field>
        )}
      </form.Field>

      <form.Field name="coverImageUrl">
        {(field) => (
          <Field>
            <FieldLabel className="text-xs font-medium">
              Marketplace Showcase Image * (Landscape, min {MIN_COVER_WIDTH}×
              {MIN_COVER_HEIGHT}px — saved as {TARGET_COVER_WIDTH}×
              {TARGET_COVER_HEIGHT}px 16:9)
            </FieldLabel>

            <div className="grid gap-4 sm:grid-cols-12 items-start">
              <div className="sm:col-span-6 aspect-video overflow-hidden rounded-lg border border-dashed border-border bg-muted/30 flex items-center justify-center">
                {field.state.value ? (
                  <img
                    src={field.state.value}
                    alt="Academy showcase preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="p-4 text-center space-y-1 text-muted-foreground">
                    <ImagePlus className="mx-auto size-6" />
                    <p className="text-xs">No showcase image uploaded yet</p>
                  </div>
                )}
              </div>

              <div className="sm:col-span-6 space-y-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors">
                  <ImagePlus className="size-4 text-primary" />
                  <span>
                    {field.state.value
                      ? 'Replace Showcase Image'
                      : 'Upload Showcase Image'}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    disabled={!canUpdateProfile}
                    onChange={handleImageSelected}
                  />
                </label>

                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  This image represents your organization on marketplace search
                  cards and your academy profile gallery.
                </p>

                {imageMetaNote && (
                  <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    {imageMetaNote}
                  </p>
                )}
              </div>
            </div>
            <FieldError errors={field.state.meta.errors} />
          </Field>
        )}
      </form.Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <form.Field name="contactEmail">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="mp-email" className="text-xs">
                Public Contact Email
              </FieldLabel>
              <Input
                id="mp-email"
                name={field.name}
                type="email"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                disabled={!canUpdateProfile}
                className="h-9 text-sm"
              />
            </Field>
          )}
        </form.Field>

        <form.Field name="websiteUrl">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="mp-website" className="text-xs">
                Website URL (Optional)
              </FieldLabel>
              <Input
                id="mp-website"
                name={field.name}
                type="url"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                disabled={!canUpdateProfile}
                placeholder="https://youracademy.example"
                className="h-9 text-sm"
              />
            </Field>
          )}
        </form.Field>
      </div>

      <div className="space-y-3 border-t border-border/50 pt-4">
        <FieldLabel className="text-xs font-semibold">
          Academy FAQs (Optional — shown on your public academy profile)
        </FieldLabel>

        <form.Field name="marketplaceFaqs">
          {(field) =>
            field.state.value.length > 0 ? (
              <div className="space-y-2">
                {field.state.value.map((faq, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-2 rounded-lg border border-border/60 bg-background p-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold text-foreground">
                        {faq.question}
                      </p>
                      <p className="text-muted-foreground">{faq.answer}</p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() =>
                        field.handleChange(
                          field.state.value.filter((_, i) => i !== idx),
                        )
                      }
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : null
          }
        </form.Field>

        <div className="grid gap-2 sm:grid-cols-12">
          <form.Field name="newFaqQuestion">
            {(field) => (
              <Input
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder="Question (e.g. What ages do you tutor?)"
                className="sm:col-span-5 h-8 text-xs"
              />
            )}
          </form.Field>
          <form.Field name="newFaqAnswer">
            {(field) => (
              <Input
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder="Clear answer for parents or applicants"
                className="sm:col-span-5 h-8 text-xs"
              />
            )}
          </form.Field>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddFaq}
            className="sm:col-span-2 h-8 text-xs"
          >
            <Plus className="size-3.5 mr-1" />
            Add FAQ
          </Button>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        {step1Complete && (
          <Button
            type="button"
            variant="outline"
            onClick={onNextStep}
            className="h-9 px-4 text-xs font-semibold"
          >
            Next Step
            <ArrowRight className="ml-1.5 size-3.5" />
          </Button>
        )}
        <Button
          type="submit"
          disabled={!canUpdateProfile || updateProfileMutation.isPending}
          className="h-9 px-5 text-xs font-semibold"
        >
          {updateProfileMutation.isPending ? (
            <>
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              Saving…
            </>
          ) : (
            'Save & Continue'
          )}
        </Button>
      </div>
    </form>
  );
}
