import { useForm } from '@tanstack/react-form';
import { Check, ExternalLink, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/button';
import { Field, FieldError } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { useUpdateOrganizationProfileMutation } from '../../../application';
import { MarketplaceFieldCard } from './marketplace-field-card';
import type { RegisterMarketplaceField } from './types';

interface WebsiteUrlCardProps {
  organizationId: string;
  slug?: string | null;
  initialWebsiteUrl: string;
  canEdit: boolean;
  registerField: RegisterMarketplaceField;
  onStatusChange: (status: string | null, error: string | null) => void;
}

const schema = z.object({
  websiteUrl: z
    .string()
    .trim()
    .refine(
      (val) =>
        val.length === 0 ||
        /^https?:\/\/.+/i.test(val),
      'Website URL must start with http:// or https://.',
    ),
});

export function WebsiteUrlCard({
  organizationId,
  slug,
  initialWebsiteUrl,
  canEdit,
  registerField,
  onStatusChange,
}: WebsiteUrlCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const updateProfile = useUpdateOrganizationProfileMutation(
    organizationId,
    slug,
  );

  const form = useForm({
    defaultValues: { websiteUrl: initialWebsiteUrl },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      onStatusChange(null, null);
      try {
        await updateProfile.mutateAsync({
          websiteUrl: value.websiteUrl.trim() || undefined,
        });
        setIsEditing(false);
        onStatusChange('Website URL saved.', null);
      } catch (err) {
        onStatusChange(
          null,
          extractErrorMessage(err, 'Could not save website URL.'),
        );
      }
    },
  });

  useEffect(() => {
    if (!isEditing) {
      form.setFieldValue('websiteUrl', initialWebsiteUrl);
    }
  }, [initialWebsiteUrl, isEditing, form]);

  const isDirty = useCallback(() => {
    return form.state.values.websiteUrl.trim() !== initialWebsiteUrl.trim();
  }, [form, initialWebsiteUrl]);

  const saveIfDirty = useCallback(async (): Promise<boolean> => {
    if (!isDirty()) return true;
    const parsed = schema.safeParse(form.state.values);
    if (!parsed.success) {
      setIsEditing(true);
      await form.handleSubmit();
      return false;
    }
    try {
      await updateProfile.mutateAsync({
        websiteUrl: parsed.data.websiteUrl || undefined,
      });
      setIsEditing(false);
      return true;
    } catch (err) {
      onStatusChange(
        null,
        extractErrorMessage(err, 'Could not save website URL.'),
      );
      return false;
    }
  }, [form, isDirty, onStatusChange, updateProfile]);

  useEffect(() => {
    registerField('websiteUrl', { isDirty, save: saveIfDirty });
    return () => registerField('websiteUrl', null);
  }, [registerField, isDirty, saveIfDirty]);

  const handleCancel = () => {
    form.setFieldValue('websiteUrl', initialWebsiteUrl);
    setIsEditing(false);
  };

  return (
    <MarketplaceFieldCard
      label="Website URL"
      isEditing={isEditing}
      canEdit={canEdit}
      isSaving={updateProfile.isPending}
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
          <form.Field name="websiteUrl">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <Input
                    type="url"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="https://youracademy.edu"
                    autoFocus
                    className="bg-background"
                  />
                  {isInvalid && (
                    <FieldError errors={field.state.meta.errors} />
                  )}
                </Field>
              );
            }}
          </form.Field>

          <div className="flex items-center justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={updateProfile.isPending}
              className="gap-1.5"
            >
              {updateProfile.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              Save
            </Button>
          </div>
        </form>
      ) : initialWebsiteUrl.trim() ? (
        <a
          href={initialWebsiteUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline break-all"
        >
          <span>{initialWebsiteUrl}</span>
          <ExternalLink className="size-3.5 shrink-0" />
        </a>
      ) : (
        <p className="text-sm italic text-muted-foreground">
          No website URL added yet.
        </p>
      )}
    </MarketplaceFieldCard>
  );
}
