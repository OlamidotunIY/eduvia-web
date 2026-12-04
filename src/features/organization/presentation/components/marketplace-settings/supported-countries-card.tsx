import { useForm } from '@tanstack/react-form';
import { Check, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { extractErrorMessage } from '@/shared/lib/errors';
import { cn } from '@/shared/lib/utils';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { CountryFlag, getCountryName } from '@/shared/ui/country-flag';
import {
  useSupportedCountriesQuery,
  useUpdateOrganizationProfileMutation,
} from '../../../application';
import { MarketplaceFieldCard } from './marketplace-field-card';
import type { RegisterMarketplaceField } from './types';

interface SupportedCountriesCardProps {
  organizationId: string;
  slug?: string | null;
  initialCountries: string[];
  canEdit: boolean;
  registerField: RegisterMarketplaceField;
  onStatusChange: (status: string | null, error: string | null) => void;
}

function normalizeCodes(codes: string[]): string[] {
  return Array.from(
    new Set(codes.map((c) => c.trim().toUpperCase()).filter(Boolean)),
  ).sort();
}

export function SupportedCountriesCard({
  organizationId,
  slug,
  initialCountries,
  canEdit,
  registerField,
  onStatusChange,
}: SupportedCountriesCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const countriesQuery = useSupportedCountriesQuery();
  const updateProfile = useUpdateOrganizationProfileMutation(
    organizationId,
    slug,
  );

  const supportedCatalog = useMemo(
    () => countriesQuery.data ?? [],
    [countriesQuery.data],
  );

  const normalizedInitial = useMemo(
    () => normalizeCodes(initialCountries),
    [initialCountries],
  );

  const form = useForm({
    defaultValues: { supportedCountries: normalizedInitial },
    onSubmit: async ({ value }) => {
      onStatusChange(null, null);
      const next = normalizeCodes(value.supportedCountries);
      try {
        await updateProfile.mutateAsync({ supportedCountries: next });
        setIsEditing(false);
        onStatusChange('Supported countries saved.', null);
      } catch (err) {
        onStatusChange(
          null,
          extractErrorMessage(err, 'Could not save supported countries.'),
        );
      }
    },
  });

  useEffect(() => {
    if (!isEditing) {
      form.setFieldValue('supportedCountries', normalizedInitial);
    }
  }, [normalizedInitial, isEditing, form]);

  const isDirty = useCallback(() => {
    const a = normalizeCodes(form.state.values.supportedCountries).join(',');
    const b = normalizedInitial.join(',');
    return a !== b;
  }, [form, normalizedInitial]);

  const saveIfDirty = useCallback(async (): Promise<boolean> => {
    if (!isDirty()) return true;
    const next = normalizeCodes(form.state.values.supportedCountries);
    try {
      await updateProfile.mutateAsync({ supportedCountries: next });
      setIsEditing(false);
      return true;
    } catch (err) {
      onStatusChange(
        null,
        extractErrorMessage(err, 'Could not save supported countries.'),
      );
      return false;
    }
  }, [form, isDirty, onStatusChange, updateProfile]);

  useEffect(() => {
    registerField('supportedCountries', { isDirty, save: saveIfDirty });
    return () => registerField('supportedCountries', null);
  }, [registerField, isDirty, saveIfDirty]);

  const handleCancel = () => {
    form.setFieldValue('supportedCountries', normalizedInitial);
    setIsEditing(false);
  };

  const catalogByCode = useMemo(
    () => new Map(supportedCatalog.map((c) => [c.code.toUpperCase(), c])),
    [supportedCatalog],
  );

  return (
    <MarketplaceFieldCard
      label="Supported Countries"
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
          <p className="text-xs text-muted-foreground">
            Select all countries from which your organization accepts students.
            This controls marketplace visibility and curriculum scope.
          </p>

          <form.Field name="supportedCountries">
            {(field) => {
              const toggleCode = (code: string) => {
                const upper = code.toUpperCase();
                const current = field.state.value;
                field.handleChange(
                  current.includes(upper)
                    ? current.filter((item) => item !== upper)
                    : [...current, upper],
                );
              };

              if (countriesQuery.isLoading) {
                return (
                  <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin text-primary" />
                    <span>Loading supported countries…</span>
                  </div>
                );
              }

              return (
                <div className="flex flex-wrap gap-2">
                  {supportedCatalog.map((country) => {
                    const checked = field.state.value.includes(
                      country.code.toUpperCase(),
                    );
                    return (
                      <button
                        key={country.code}
                        type="button"
                        onClick={() => toggleCode(country.code)}
                        className={cn(
                          'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                          checked
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-background/80 text-muted-foreground hover:bg-background hover:text-foreground',
                        )}
                      >
                        <CountryFlag code={country.code} name={country.name} />
                        <span>{country.name}</span>
                        <span
                          className={cn(
                            'font-mono text-[10px]',
                            checked
                              ? 'text-primary-foreground/80'
                              : 'text-muted-foreground',
                          )}
                        >
                          {country.code}
                        </span>
                        {checked && <Check className="size-3 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              );
            }}
          </form.Field>

          <div className="flex items-center justify-end">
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
          </div>
        </form>
      ) : normalizedInitial.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {normalizedInitial.map((code) => {
            const item = catalogByCode.get(code);
            const name = item?.name ?? getCountryName(code);
            return (
              <Badge
                key={code}
                variant="secondary"
                className="gap-1.5 bg-background/75 py-1 px-2.5 text-xs font-medium"
              >
                <CountryFlag code={code} name={name} />
                <span>{name}</span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {code}
                </span>
              </Badge>
            );
          })}
        </div>
      ) : (
        <p className="text-sm italic text-muted-foreground">
          No supported countries selected yet. Choose where you accept students
          from.
        </p>
      )}
    </MarketplaceFieldCard>
  );
}
