import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/shared/ui/button';
import { APP_ROUTES } from '@/shared/constant/routes.constants';
import { sessionStore } from '@/shared/store';
import { useCreateOrganizationMutation } from '../../application';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your organization name.'),
  slug: z
    .string()
    .trim()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Use lowercase letters, numbers, and hyphens only.',
    ),
  description: z.string().trim().optional(),
  contactEmail: z.email('Enter a valid contact email.'),
  country: z
    .string()
    .trim()
    .length(2, 'Use a two-letter country code, for example NG.'),
  marketplaceListed: z.boolean().default(false),
  acceptingTeachers: z.boolean().default(false),
});

export function CreateOrganizationPage() {
  const navigate = useNavigate();
  const currentUser = sessionStore((state) => state.currentUser);
  const createOrganization = useCreateOrganizationMutation();
  const [isWaitingForWorkspace, setIsWaitingForWorkspace] = useState(false);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      contactEmail: currentUser?.user.email ?? '',
      country: 'NG',
      marketplaceListed: false,
      acceptingTeachers: false,
    },
  });
  const nameField = form.register('name');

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
      <Link className="text-sm text-primary hover:underline" to={APP_ROUTES.HOME}>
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
        onSubmit={form.handleSubmit((input) =>
          createOrganization.mutate(
            {
              name: input.name,
              slug: input.slug,
              description: input.description || undefined,
              contactEmail: input.contactEmail,
              country: input.country.toUpperCase(),
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              marketplaceListed: input.marketplaceListed,
              acceptingTeachers: input.acceptingTeachers,
            },
            { onSuccess: () => setIsWaitingForWorkspace(true) },
          ),
        )}
      >
        <label className="grid gap-2 text-sm font-medium text-slate-900">
          Academy name
          <input
            className="h-10 rounded-md border border-slate-300 bg-white px-3 text-slate-900"
            placeholder="Summit STEM Academy"
            {...nameField}
            onBlur={(event) => {
              nameField.onBlur(event);
              if (!form.getValues('slug')) {
                form.setValue(
                  'slug',
                  event.target.value
                    .toLowerCase()
                    .trim()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-|-$/g, ''),
                );
              }
            }}
          />
          <span className="text-xs text-destructive">
            {form.formState.errors.name?.message}
          </span>
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-900">
          Academy URL slug
          <input
            className="h-10 rounded-md border border-slate-300 bg-white px-3 text-slate-900"
            placeholder="summit-stem-academy"
            {...form.register('slug')}
          />
          <span className="text-xs text-destructive">
            {form.formState.errors.slug?.message}
          </span>
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-900">
          Short description (shown on marketplace cards)
          <textarea
            rows={3}
            className="rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-900"
            placeholder="Specialists in Mathematics, Sciences & IGCSE/WAEC live tutoring for Grades 6–12."
            {...form.register('description')}
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="grid gap-2 text-sm font-medium text-slate-900">
            Contact email
            <input
              className="h-10 rounded-md border border-slate-300 bg-white px-3 text-slate-900"
              type="email"
              {...form.register('contactEmail')}
            />
            <span className="text-xs text-destructive">
              {form.formState.errors.contactEmail?.message}
            </span>
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-900">
            Country code
            <input
              className="h-10 rounded-md border border-slate-300 bg-white px-3 uppercase text-slate-900"
              maxLength={2}
              {...form.register('country')}
            />
            <span className="text-xs text-destructive">
              {form.formState.errors.country?.message}
            </span>
          </label>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
          Next step after creation: upload your 16:9 showcase image and publish
          at least one tuition plan in{' '}
          <strong className="text-slate-900">Marketplace Setup</strong> to open
          for student enrollments and teacher hiring.
        </div>

        {createOrganization.error && (
          <p className="text-sm text-destructive">
            {createOrganization.error instanceof Error
              ? createOrganization.error.message
              : 'We could not create your organization.'}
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
