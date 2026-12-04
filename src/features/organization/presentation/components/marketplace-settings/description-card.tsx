import { useForm } from '@tanstack/react-form';
import { Check, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/button';
import { Field, FieldError } from '@/shared/ui/field';
import { Textarea } from '@/shared/ui/textarea';
import { useUpdateOrganizationProfileMutation } from '../../../application';
import { MarketplaceFieldCard } from './marketplace-field-card';
import type { RegisterMarketplaceField } from './types';

interface DescriptionCardProps {
  organizationId: string;
  slug?: string | null;
  initialDescription: string;
  canEdit: boolean;
  registerField: RegisterMarketplaceField;
  onStatusChange: (status: string | null, error: string | null) => void;
}

const schema = z.object({
  description: z
    .string()
    .trim()
    .min(
      20,
      'Please write at least 20 characters explaining what your organization teaches.',
    ),
});

export function DescriptionCard({
  organizationId,
  slug,
  initialDescription,
  canEdit,
  registerField,
  onStatusChange,
}: DescriptionCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const updateProfile = useUpdateOrganizationProfileMutation(
    organizationId,
    slug,
  );

  const form = useForm({
    defaultValues: { description: initialDescription },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      onStatusChange(null, null);
      try {
        await updateProfile.mutateAsync({
          description: value.description.trim(),
        });
        setIsEditing(false);
        onStatusChange('Description saved.', null);
      } catch (err) {
        onStatusChange(
          null,
          extractErrorMessage(err, 'Could not save description.'),
        );
      }
    },
  });

  useEffect(() => {
    if (!isEditing) {
      form.setFieldValue('description', initialDescription);
    }
  }, [initialDescription, isEditing, form]);

  const isDirty = useCallback(() => {
    return form.state.values.description.trim() !== initialDescription.trim();
  }, [form, initialDescription]);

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
        description: parsed.data.description,
      });
      setIsEditing(false);
      return true;
    } catch (err) {
      onStatusChange(
        null,
        extractErrorMessage(err, 'Could not save description.'),
      );
      return false;
    }
  }, [form, isDirty, onStatusChange, updateProfile]);

  useEffect(() => {
    registerField('description', { isDirty, save: saveIfDirty });
    return () => registerField('description', null);
  }, [registerField, isDirty, saveIfDirty]);

  const handleCancel = () => {
    form.setFieldValue('description', initialDescription);
    setIsEditing(false);
  };

  return (
    <MarketplaceFieldCard
      label="Description"
      required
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
          <form.Field name="description">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              const charCount = field.state.value.trim().length;
              return (
                <Field data-invalid={isInvalid}>
                  <Textarea
                    rows={4}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="Describe what your organization teaches, who you serve, and what makes your classes stand out (minimum 20 characters)..."
                    autoFocus
                    className="bg-background"
                  />
                  <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Minimum 20 characters</span>
                    <span
                      className={
                        charCount >= 20
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : ''
                      }
                    >
                      {charCount} / 20+
                    </span>
                  </div>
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
      ) : initialDescription.trim() ? (
        <p className="text-sm leading-relaxed text-foreground whitespace-pre-line">
          {initialDescription}
        </p>
      ) : (
        <p className="text-sm italic text-muted-foreground">
          No description added yet. Explain what your organization does (min 20
          characters).
        </p>
      )}
    </MarketplaceFieldCard>
  );
}
