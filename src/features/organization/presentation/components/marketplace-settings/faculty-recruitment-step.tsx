import { ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import { HiringRolesCard } from './hiring-roles-card';
import { HiringSubjectsCard } from './hiring-subjects-card';
import { RecruitmentStatusCard } from './recruitment-status-card';
import type { MarketplaceFieldHandle, RegisterMarketplaceField } from './types';

interface FacultyRecruitmentStepProps {
  organizationId: string;
  slug?: string | null;
  acceptingTeachers: boolean;
  savedHiringSubjectIds: string[];
  canManageMarketplace: boolean;
  onStatusChange: (status: string | null, error: string | null) => void;
  onNextStep?: () => void;
}

export function FacultyRecruitmentStep({
  organizationId,
  slug,
  acceptingTeachers,
  savedHiringSubjectIds,
  canManageMarketplace,
  onStatusChange,
  onNextStep,
}: FacultyRecruitmentStepProps) {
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

  const handleSavePending = async () => {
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

      onStatusChange(
        savedCount > 0
          ? `Saved ${savedCount} updated recruitment setting${savedCount === 1 ? '' : 's'}.`
          : 'All recruitment settings are already up to date.',
        null,
      );
    } finally {
      setIsSavingAll(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col justify-between gap-8 pb-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 items-start">
        <div className="space-y-5">
          <RecruitmentStatusCard
            organizationId={organizationId}
            slug={slug}
            acceptingTeachers={acceptingTeachers}
            savedHiringSubjectIds={savedHiringSubjectIds}
            canEdit={canManageMarketplace}
            registerField={registerField}
            onStatusChange={onStatusChange}
          />

          <HiringSubjectsCard
            organizationId={organizationId}
            slug={slug}
            savedSubjectIds={savedHiringSubjectIds}
            canEdit={canManageMarketplace}
            registerField={registerField}
            onStatusChange={onStatusChange}
          />
        </div>

        <div className="space-y-5">
          <HiringRolesCard
            organizationId={organizationId}
            canEdit={canManageMarketplace}
            registerField={registerField}
            onStatusChange={onStatusChange}
          />
        </div>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          render={<Link to="?step=tuition" />}
          className="gap-2"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Tuition &amp; Enrollment</span>
        </Button>

        <div className="flex items-center gap-2.5">
          {canManageMarketplace ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleSavePending()}
              disabled={isSavingAll}
              className="gap-2"
            >
              {isSavingAll ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Check className="size-4" />
              )}
              <span>Save Changes</span>
            </Button>
          ) : null}

          {onNextStep ? (
            <Button
              type="button"
              onClick={onNextStep}
              className="gap-2"
            >
              <span>Continue to Payouts</span>
              <ArrowRight className="size-4" />
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
