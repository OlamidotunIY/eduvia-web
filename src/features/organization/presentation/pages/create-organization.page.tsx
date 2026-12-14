import { useForm } from '@tanstack/react-form';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { APP_ROUTES } from '@/shared/constant/routes.constants';
import { getSignupCountry } from '@/features/authentication';
import { extractErrorMessage } from '@/shared/lib/errors';
import { sessionStore } from '@/shared/store';
import { Button } from '@/shared/ui/button';
import { Field, FieldError, FieldLabel } from '@/shared/ui/field';
import { useCreateOrganizationMutation } from '../../application';

const createOrgSchema = z.object({
  name: z.string().trim().min(2, 'Enter your organization name.'),
  slug: z
    .string()
    .trim()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Use lowercase letters, numbers, and hyphens only.',
    ),
  description: z.string(),
  contactEmail: z.email('Enter a valid contact email.'),
  country: z
    .string()
    .trim()
    .length(2, 'Use a two-letter country code, for example NG.'),
});

export function CreateOrganizationPage() {
  const navigate = useNavigate();
  const currentUser = sessionStore((state) => state.currentUser);
  const createOrganization = useCreateOrganizationMutation();
  const [isWaitingForWorkspace, setIsWaitingForWorkspace] = useState(false);

  const form = useForm({
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      contactEmail: currentUser?.user.email ?? '',
      country: getSignupCountry() ?? 'NG',
    },
    validators: {
      onSubmit: createOrgSchema,
    },
    onSubmit: async ({ value }) => {
      createOrganization.mutate(
        {
          name: value.name.trim(),
          slug: value.slug.trim(),
          description: value.description.trim() || undefined,
          contactEmail: value.contactEmail.trim(),
          country: value.country.trim().toUpperCase(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          marketplaceListed: false,
          acceptingTeachers: false,
        },
        { onSuccess: () => setIsWaitingForWorkspace(true) },
      );
    },
  });

  useEffect(() => {
    if (isWaitingForWorkspace && currentUser?.activeOrganization) {
      navigate(APP_ROUTES.ORGANIZATION_MARKETPLACE_SETTINGS, { replace: true });
    }
  }, [currentUser?.activeOrganization, isWaitingForWorkspace, navigate]);

  if (isWaitingForWorkspace) {
    return (
      <section className="mx-auto max-w-xl py-16 text-center">
        <div className="mx-auto size-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
        <p className="mt-7 text-sm font-medium text-primary">
          Organization created
        </p>
        <h1 className="mt-2 font-heading text-3xl font-semibold">
          Setting up your workspace
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
          We are assigning you as the organization owner. This screen will
          continue automatically as soon as your academy workspace is ready.
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-xl py-10 px-4">
      <Link
        className="text-sm text-primary hover:underline"
        to={APP_ROUTES.MARKETPLACE_SUBJECTS}
      >
        ← Back to marketplace
      </Link>
      <h1 className="mt-5 font-heading text-3xl font-semibold text-slate-950">
        Create your academy
      </h1>
      <p className="mt-3 text-sm text-slate-600">
        You will become the academy administrator. You can publish on the Eduvia
        Marketplace immediately or manage visibility anytime from Dashboard
        Settings.
      </p>
      <form
        className="mt-8 space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="name">
          {(field) => (
            <Field>
              <FieldLabel className="text-sm font-medium text-slate-900">
                Academy name
              </FieldLabel>
              <input
                name={field.name}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={(event) => {
                  field.handleBlur();
                  if (!form.state.values.slug) {
                    form.setFieldValue(
                      'slug',
                      event.target.value
                        .toLowerCase()
                        .trim()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-|-$/g, ''),
                    );
                  }
                }}
                className="h-10 rounded-md border border-slate-300 bg-white px-3 text-slate-900"
                placeholder="Summit STEM Academy"
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>

        <form.Field name="slug">
          {(field) => (
            <Field>
              <FieldLabel className="text-sm font-medium text-slate-900">
                Academy URL slug
              </FieldLabel>
              <input
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                className="h-10 rounded-md border border-slate-300 bg-white px-3 text-slate-900"
                placeholder="summit-stem-academy"
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>

        <form.Field name="description">
          {(field) => (
            <Field>
              <FieldLabel className="text-sm font-medium text-slate-900">
                Short description (shown on marketplace cards)
              </FieldLabel>
              <textarea
                name={field.name}
                rows={3}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                className="rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-900"
                placeholder="Specialists in Mathematics, Sciences & IGCSE/WAEC live tutoring for Grades 6–12."
              />
            </Field>
          )}
        </form.Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <form.Field name="contactEmail">
            {(field) => (
              <Field>
                <FieldLabel className="text-sm font-medium text-slate-900">
                  Contact email
                </FieldLabel>
                <input
                  name={field.name}
                  type="email"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  className="h-10 rounded-md border border-slate-300 bg-white px-3 text-slate-900"
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>

          <form.Field name="country">
            {(field) => (
              <Field>
                <FieldLabel className="text-sm font-medium text-slate-900">
                  Country code
                </FieldLabel>
                <input
                  name={field.name}
                  maxLength={2}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) =>
                    field.handleChange(e.target.value.toUpperCase())
                  }
                  className="h-10 rounded-md border border-slate-300 bg-white px-3 uppercase text-slate-900"
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
          Next step after creation: upload your 16:9 showcase image and publish
          at least one tuition plan in{' '}
          <strong className="text-slate-900">Marketplace Setup</strong> to open
          for student enrollments and teacher hiring.
        </div>

        {createOrganization.error && (
          <p className="text-sm text-destructive">
            {extractErrorMessage(
              createOrganization.error,
              'We could not create your organization.',
            )}
          </p>
        )}

        <Button
          className="w-full bg-emerald-700 hover:bg-emerald-800 text-white"
          size="lg"
          type="submit"
          disabled={createOrganization.isPending}
        >
          {createOrganization.isPending
            ? 'Creating organization…'
            : 'Create academy'}
        </Button>
      </form>
    </section>
  );
}
