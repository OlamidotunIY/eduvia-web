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

interface PublicContactEmailCardProps {
  organizationId: string;
  slug?: string | null;
  initialEmail: string;
  canEdit: boolean;
  registerField: RegisterMarketplaceField;
  onStatusChange: (status: string | null, error: string | null) => void;
}

const schema = z.object({
  publicContactEmail: z
    .string()
    .trim()
    .refine(
      (val) => val.length === 0 || z.string().email().safeParse(val).success,
      'Please enter a valid email address.',
    ),
});

export function PublicContactEmailCard({
  organizationId,
  slug,
  initialEmail,
  canEdit,
  registerField,
  onStatusChange,
}: PublicContactEmailCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const updateProfile = useUpdateOrganizationProfileMutation(
    organizationId,
    slug,
  );

  const form = useForm({
    defaultValues: { publicContactEmail: initialEmail },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      onStatusChange(null, null);
      try {
        await updateProfile.mutateAsync({
          publicContactEmail: value.publicContactEmail.trim() || null,
        });
        setIsEditing(false);
        onStatusChange('Public contact email saved.', null);
      } catch (err) {
        onStatusChange(
          null,
          extractErrorMessage(err, 'Could not save public contact email.'),
        );
      }
    },
  });

  useEffect(() => {
    if (!isEditing) {
      form.setFieldValue('publicContactEmail', initialEmail);
    }
  }, [initialEmail, isEditing, form]);

  const isDirty = useCallback(() => {
    return form.state.values.publicContactEmail.trim() !== initialEmail.trim();
  }, [form, initialEmail]);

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
        publicContactEmail: parsed.data.publicContactEmail || null,
      });
      setIsEditing(false);
      return true;
    } catch (err) {
      onStatusChange(
        null,
        extractErrorMessage(err, 'Could not save public contact email.'),
      );
      return false;
    }
  }, [form, isDirty, onStatusChange, updateProfile]);

  useEffect(() => {
    registerField('publicContactEmail', { isDirty, save: saveIfDirty });
    return () => registerField('publicContactEmail', null);
  }, [registerField, isDirty, saveIfDirty]);

  const handleCancel = () => {
    form.setFieldValue('publicContactEmail', initialEmail);
    setIsEditing(false);
  };

  return (
    <MarketplaceFieldCard
      label="Public Contact Email"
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
          <form.Field name="publicContactEmail">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <Input
                    type="email"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="admissions@youracademy.edu"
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
      ) : initialEmail.trim() ? (
        <p className="text-sm font-medium text-foreground">{initialEmail}</p>
      ) : (
        <p className="text-sm italic text-muted-foreground">
          No public contact email added yet.
        </p>
      )}
    </MarketplaceFieldCard>
  );
}
