import { useForm } from '@tanstack/react-form';
import { Check, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/button';
import { Field, FieldError } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { useUpdateOrganizationProfileMutation } from '../../../application';
import { MarketplaceFieldCard } from './marketplace-field-card';
import type { RegisterMarketplaceField } from './types';

interface OrganizationNameCardProps {
  organizationId: string;
  slug?: string | null;
  initialName: string;
  canEdit: boolean;
  registerField: RegisterMarketplaceField;
  onStatusChange: (status: string | null, error: string | null) => void;
}

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Organization name must be at least 2 characters.'),
});

export function OrganizationNameCard({
  organizationId,
  slug,
  initialName,
  canEdit,
  registerField,
  onStatusChange,
}: OrganizationNameCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const updateProfile = useUpdateOrganizationProfileMutation(
    organizationId,
    slug,
  );

  const form = useForm({
    defaultValues: { name: initialName },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      onStatusChange(null, null);
      try {
        await updateProfile.mutateAsync({ name: value.name.trim() });
        setIsEditing(false);
        onStatusChange('Organization name saved.', null);
      } catch (err) {
        onStatusChange(
          null,
          extractErrorMessage(err, 'Could not save organization name.'),
        );
      }
    },
  });

  useEffect(() => {
    if (!isEditing) {
      form.setFieldValue('name', initialName);
    }
  }, [initialName, isEditing, form]);

  const isDirty = useCallback(() => {
    return form.state.values.name.trim() !== initialName.trim();
  }, [form, initialName]);

  const saveIfDirty = useCallback(async (): Promise<boolean> => {
    if (!isDirty()) return true;
    const parsed = schema.safeParse(form.state.values);
    if (!parsed.success) {
      setIsEditing(true);
      await form.handleSubmit();
      return false;
    }
    try {
      await updateProfile.mutateAsync({ name: parsed.data.name });
      setIsEditing(false);
      return true;
    } catch (err) {
      onStatusChange(
        null,
        extractErrorMessage(err, 'Could not save organization name.'),
      );
      return false;
    }
  }, [form, isDirty, onStatusChange, updateProfile]);

  useEffect(() => {
    registerField('name', { isDirty, save: saveIfDirty });
    return () => registerField('name', null);
  }, [registerField, isDirty, saveIfDirty]);

  const handleCancel = () => {
    form.setFieldValue('name', initialName);
    setIsEditing(false);
  };

  return (
    <MarketplaceFieldCard
      label="Organization Name"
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
          <form.Field name="name">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <Input
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="e.g., BrightPath Academy"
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

          <div className="flex items-center justify-end gap-2">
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
      ) : initialName.trim() ? (
        <p className="text-base font-semibold text-foreground">{initialName}</p>
      ) : (
        <p className="text-sm italic text-muted-foreground">
          No organization name set yet.
        </p>
      )}
    </MarketplaceFieldCard>
  );
}
