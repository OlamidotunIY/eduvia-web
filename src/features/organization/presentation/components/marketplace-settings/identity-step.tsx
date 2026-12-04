import { ArrowRight, Loader2 } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import type { OrganizationFaqItemDto } from '@/shared/api/generated';
import type { OrganizationPublicProfile } from '@/shared/domain';
import { Button } from '@/shared/ui/button';
import { stripRichTextToPlainText } from '@/shared/ui/rich-text-editor';
import { AcademicFaqsCard } from './academic-faqs-card';
import { DescriptionCard } from './description-card';
import { OrganizationNameCard } from './organization-name-card';
import { PublicContactEmailCard } from './public-contact-email-card';
import { ShowcaseImageCard } from './showcase-image-card';
import { SupportedCountriesCard } from './supported-countries-card';
import type { MarketplaceFieldHandle, RegisterMarketplaceField } from './types';
import { WebsiteUrlCard } from './website-url-card';

interface IdentityStepProps {
  organizationId: string;
  slug?: string | null;
  activeOrgName: string;
  profile?: OrganizationPublicProfile | null;
  canUpdateProfile: boolean;
  onStatusChange: (status: string | null, error: string | null) => void;
  onNextStep: () => void;
}

export function IdentityStep({
  organizationId,
  slug,
  activeOrgName,
  profile,
  canUpdateProfile,
  onStatusChange,
  onNextStep,
}: IdentityStepProps) {
  const fieldsRef = useRef<Map<string, MarketplaceFieldHandle>>(new Map());
  const [isSavingAll, setIsSavingAll] = useState(false);

  const registerField: RegisterMarketplaceField = useCallback(
    (fieldKey, handle) => {
      if (handle) {
        fieldsRef.current.set(fieldKey, handle);
      } else {
        fieldsRef.current.delete(fieldKey);
      }
    },
    [],
  );

  const handleSaveAndNext = async () => {
    onStatusChange(null, null);
    setIsSavingAll(true);
    try {
      let savedCount = 0;
      for (const handle of fieldsRef.current.values()) {
        if (!handle.isDirty()) {
          continue;
        }
        const ok = await handle.save();
        if (!ok) {
          return;
        }
        savedCount += 1;
      }

      const nameOk = (profile?.name ?? activeOrgName ?? '').trim().length >= 2;
      const countriesOk = (profile?.supportedCountries?.length ?? 0) > 0;
      const descOk =
        stripRichTextToPlainText(profile?.description ?? '').length >= 20;
      const coverOk = Boolean(profile?.coverImageUrl);
      const emailOk = Boolean(profile?.publicContactEmail?.trim());
      const faqsOk = (profile?.marketplaceFaqs?.length ?? 0) >= 1;

      if (!nameOk || !countriesOk || !descOk || !coverOk || !emailOk || !faqsOk) {
        if (savedCount === 0) {
          onStatusChange(
            null,
            'Complete Organization Name, Supported Countries, Description (min 20 characters), Showcase Image, Public Contact Email, and at least 1 Academic FAQ before continuing.',
          );
          return;
        }
      }

      if (savedCount > 0) {
        onStatusChange(
          `Saved ${savedCount} updated field${savedCount === 1 ? '' : 's'}.`,
          null,
        );
      }
      onNextStep();
    } finally {
      setIsSavingAll(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col justify-between gap-8 pb-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 items-start">
        <div className="space-y-5">
          <OrganizationNameCard
            organizationId={organizationId}
            slug={slug}
            initialName={profile?.name ?? activeOrgName ?? ''}
            canEdit={canUpdateProfile}
            registerField={registerField}
            onStatusChange={onStatusChange}
          />

          <SupportedCountriesCard
            organizationId={organizationId}
            slug={slug}
            initialCountries={profile?.supportedCountries ?? []}
            canEdit={canUpdateProfile}
            registerField={registerField}
            onStatusChange={onStatusChange}
          />

          <DescriptionCard
            organizationId={organizationId}
            slug={slug}
            initialDescription={profile?.description ?? ''}
            canEdit={canUpdateProfile}
            registerField={registerField}
            onStatusChange={onStatusChange}
          />

          <PublicContactEmailCard
            organizationId={organizationId}
            slug={slug}
            initialEmail={profile?.publicContactEmail ?? ''}
            canEdit={canUpdateProfile}
            registerField={registerField}
            onStatusChange={onStatusChange}
          />
        </div>

        <div className="space-y-5">
          <ShowcaseImageCard
            organizationId={organizationId}
            slug={slug}
            initialCoverImageUrl={profile?.coverImageUrl ?? ''}
            canEdit={canUpdateProfile}
            registerField={registerField}
            onStatusChange={onStatusChange}
          />

          <WebsiteUrlCard
            organizationId={organizationId}
            slug={slug}
            initialWebsiteUrl={profile?.websiteUrl ?? ''}
            canEdit={canUpdateProfile}
            registerField={registerField}
            onStatusChange={onStatusChange}
          />

          <AcademicFaqsCard
            organizationId={organizationId}
            slug={slug}
            initialFaqs={
              (profile?.marketplaceFaqs ?? []) as OrganizationFaqItemDto[]
            }
            canEdit={canUpdateProfile}
            registerField={registerField}
            onStatusChange={onStatusChange}
          />
        </div>
      </div>

      {canUpdateProfile ? (
        <div className="mt-auto flex items-center justify-end pt-4">
          <Button
            type="button"
            onClick={() => void handleSaveAndNext()}
            disabled={isSavingAll}
            className="gap-2"
          >
            {isSavingAll ? (
              <Loader2 className="size-4 animate-spin" />
            ) : null}
            <span>Save &amp; Next</span>
            <ArrowRight className="size-4" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
