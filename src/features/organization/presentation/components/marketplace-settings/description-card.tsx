import { useForm } from '@tanstack/react-form';
import { Check, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/button';
import { Field, FieldError } from '@/shared/ui/field';
import {
  RichTextContent,
  RichTextEditor,
  stripRichTextToPlainText,
} from '@/shared/ui/rich-text-editor';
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
  description: z.string().refine(
    (val) => stripRichTextToPlainText(val).length >= 20,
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
        description: parsed.data.description.trim(),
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
              return (
                <Field data-invalid={isInvalid}>
                  <RichTextEditor
                    value={field.state.value}
                    onChange={(html) => field.handleChange(html)}
                    onBlur={field.handleBlur}
                    placeholder="Describe what your organization teaches, who you serve, and what makes your classes stand out (minimum 20 characters)..."
                    variant="full"
                    minLength={20}
                    showCharacterCount
                    invalid={isInvalid}
                    autoFocus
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
      ) : (
        <RichTextContent
          content={initialDescription}
          fallback={
            <p className="text-xs italic text-muted-foreground">
              Add a description (minimum 20 characters) explaining what your
              organization teaches.
            </p>
          }
        />
      )}
    </MarketplaceFieldCard>
  );
}
