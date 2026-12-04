import { useForm } from '@tanstack/react-form';
import { Check, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/button';
import { CountryFlag, getCountryName } from '@/shared/ui/country-flag';
import { Field, FieldError } from '@/shared/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/shared/ui/select';
import {
  useSupportedCountriesQuery,
  useUpdateOrganizationProfileMutation,
} from '../../../application';
import { MarketplaceFieldCard } from './marketplace-field-card';
import type { RegisterMarketplaceField } from './types';

interface CountryCodeCardProps {
  organizationId: string;
  slug?: string | null;
  initialCountry: string;
  canEdit: boolean;
  registerField: RegisterMarketplaceField;
  onStatusChange: (status: string | null, error: string | null) => void;
}

const schema = z.object({
  country: z.string().trim().min(2, 'Please select a country.'),
});

export function CountryCodeCard({
  organizationId,
  slug,
  initialCountry,
  canEdit,
  registerField,
  onStatusChange,
}: CountryCodeCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const countriesQuery = useSupportedCountriesQuery();
  const updateProfile = useUpdateOrganizationProfileMutation(
    organizationId,
    slug,
  );

  const countries = useMemo(
    () => countriesQuery.data ?? [],
    [countriesQuery.data],
  );

  const normalizedInitial = (initialCountry || '').trim().toUpperCase();

  const form = useForm({
    defaultValues: { country: normalizedInitial },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      onStatusChange(null, null);
      try {
        await updateProfile.mutateAsync({
          country: value.country.trim().toUpperCase(),
        });
        setIsEditing(false);
        onStatusChange('Country saved.', null);
      } catch (err) {
        onStatusChange(
          null,
          extractErrorMessage(err, 'Could not save country.'),
        );
      }
    },
  });

  useEffect(() => {
    if (!isEditing) {
      form.setFieldValue('country', normalizedInitial);
    }
  }, [normalizedInitial, isEditing, form]);

  const isDirty = useCallback(() => {
    return form.state.values.country.trim().toUpperCase() !== normalizedInitial;
  }, [form, normalizedInitial]);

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
        country: parsed.data.country.toUpperCase(),
      });
      setIsEditing(false);
      return true;
    } catch (err) {
      onStatusChange(null, extractErrorMessage(err, 'Could not save country.'));
      return false;
    }
  }, [form, isDirty, onStatusChange, updateProfile]);

  useEffect(() => {
    registerField('country', { isDirty, save: saveIfDirty });
    return () => registerField('country', null);
  }, [registerField, isDirty, saveIfDirty]);

  const handleCancel = () => {
    form.setFieldValue('country', normalizedInitial);
    setIsEditing(false);
  };

  const selectedCountryItem = useMemo(
    () => countries.find((c) => c.code.toUpperCase() === normalizedInitial),
    [countries, normalizedInitial],
  );

  return (
    <MarketplaceFieldCard
      label="Country"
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
          <form.Field name="country">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              const current = countries.find(
                (c) => c.code.toUpperCase() === field.state.value.toUpperCase(),
              );
              return (
                <Field data-invalid={isInvalid}>
                  <Select
                    value={field.state.value}
                    onValueChange={(val) => field.handleChange(val ?? '')}
                  >
                    <SelectTrigger className="w-full bg-background">
                      {current ? (
                        <span className="flex items-center gap-2 text-sm">
                          <CountryFlag code={current.code} name={current.name} />
                          <span>{current.name}</span>
                          <span className="font-mono text-xs text-muted-foreground">
                            ({current.code})
                          </span>
                        </span>
                      ) : field.state.value ? (
                        <span className="flex items-center gap-2 text-sm">
                          <CountryFlag
                            code={field.state.value}
                            name={getCountryName(field.state.value)}
                          />
                          <span>{getCountryName(field.state.value)}</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          {countriesQuery.isLoading
                            ? 'Loading supported countries…'
                            : 'Select a country'}
                        </span>
                      )}
                    </SelectTrigger>
                    <SelectContent>
                      {countries.map((country) => (
                        <SelectItem key={country.code} value={country.code}>
                          <div className="flex items-center gap-2">
                            <CountryFlag
                              code={country.code}
                              name={country.name}
                            />
                            <span>{country.name}</span>
                            <span className="font-mono text-xs text-muted-foreground">
                              {country.code}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {isInvalid && (
                    <FieldError errors={field.state.meta.errors} />
                  )}
                </Field>
              );
            }}
          </form.Field>

          <Button
            type="submit"
            size="sm"
            disabled={updateProfile.isPending || countriesQuery.isLoading}
            className="gap-1.5"
          >
            {updateProfile.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Check className="size-3.5" />
            )}
            Save
          </Button>
        </form>
      ) : normalizedInitial ? (
        <div className="flex items-center gap-2.5 text-sm font-medium text-foreground">
          <CountryFlag
            code={normalizedInitial}
            name={selectedCountryItem?.name ?? getCountryName(normalizedInitial)}
          />
          <span>
            {selectedCountryItem?.name ?? getCountryName(normalizedInitial)}
          </span>
          <span className="rounded bg-background/70 px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
            {normalizedInitial}
          </span>
        </div>
      ) : (
        <p className="text-sm italic text-muted-foreground">
          No country selected yet.
        </p>
      )}
    </MarketplaceFieldCard>
  );
}
