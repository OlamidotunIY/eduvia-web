import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  CreditCard,
  ExternalLink,
  ImagePlus,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Store,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePlatformSubjectsTaxonomyQuery } from '@/features/curriculum';
import { apiClient } from '@/shared/api';
import { academyDetailRoute } from '@/shared/constant/routes.constants';
import type { MarketplaceFaqItem } from '@/shared/domain';
import { sessionStore } from '@/shared/store';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { Switch } from '@/shared/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { Textarea } from '@/shared/ui/textarea';
import {
  useOrganizationPublicProfileQuery,
  useTeacherApplicationSettingsQuery,
  useUpdateApplicationSettingsMutation,
  useUpdateOrganizationProfileMutation,
} from '../../application';

const MIN_COVER_WIDTH = 800;
const MIN_COVER_HEIGHT = 450;
const TARGET_COVER_WIDTH = 1200;
const TARGET_COVER_HEIGHT = 675;

interface OrgSubjectRecord {
  id: string;
  name: string;
  description: string | null;
  platformSubjectId: string | null;
  isActive: boolean;
}

interface OrgPlanRecord {
  id: string;
  subjectId: string;
  name: string;
  description: string | null;
  priceAmount: number;
  currency: string;
  billingInterval: 'monthly' | 'quarterly' | 'annually';
  lessonsPerInterval: number;
  isActive: boolean;
}

interface ProfileDraft {
  name?: string;
  description?: string;
  coverImageUrl?: string | null;
  websiteUrl?: string;
  contactEmail?: string;
  country?: string;
  marketplaceFaqs?: MarketplaceFaqItem[];
}

function readErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const axiosLike = err as {
      response?: { data?: { message?: string | string[] } };
      message?: string;
    };
    const apiMsg = axiosLike.response?.data?.message;
    if (Array.isArray(apiMsg)) return apiMsg.join(', ');
    if (typeof apiMsg === 'string' && apiMsg.trim()) return apiMsg;
    if (axiosLike.message) return axiosLike.message;
  }
  return fallback;
}

/**
 * Validates minimum landscape dimensions (800x450) and normalizes to a crisp
 * 1200x675 (16:9) JPEG data URI suitable for Marketplace showcase cards & hero gallery.
 */
async function processShowcaseImage(file: File): Promise<{
  dataUrl: string;
  sourceWidth: number;
  sourceHeight: number;
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid PNG, JPG, or WebP image file.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image file must be under 10 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Could not read image file.'));
      element.src = objectUrl;
    });

    if (img.naturalWidth < MIN_COVER_WIDTH || img.naturalHeight < MIN_COVER_HEIGHT) {
      throw new Error(
        `Image is too small (${img.naturalWidth}×${img.naturalHeight}px). Minimum required size is ${MIN_COVER_WIDTH}×${MIN_COVER_HEIGHT}px.`,
      );
    }
    if (img.naturalWidth <= img.naturalHeight) {
      throw new Error(
        `Please upload a landscape image (width must exceed height). Detected ${img.naturalWidth}×${img.naturalHeight}px.`,
      );
    }

    const canvas = document.createElement('canvas');
    canvas.width = TARGET_COVER_WIDTH;
    canvas.height = TARGET_COVER_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser could not process the image.');
    }

    const targetRatio = TARGET_COVER_WIDTH / TARGET_COVER_HEIGHT;
    const sourceRatio = img.naturalWidth / img.naturalHeight;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;

    if (sourceRatio > targetRatio) {
      sw = Math.round(img.naturalHeight * targetRatio);
      sx = Math.round((img.naturalWidth - sw) / 2);
    } else if (sourceRatio < targetRatio) {
      sh = Math.round(img.naturalWidth / targetRatio);
      sy = Math.round((img.naturalHeight - sh) / 2);
    }

    ctx.drawImage(
      img,
      sx,
      sy,
      sw,
      sh,
      0,
      0,
      TARGET_COVER_WIDTH,
      TARGET_COVER_HEIGHT,
    );

    return {
      dataUrl: canvas.toDataURL('image/jpeg', 0.86),
      sourceWidth: img.naturalWidth,
      sourceHeight: img.naturalHeight,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function OrganizationMarketplaceSettingsPanel() {
  const queryClient = useQueryClient();
  const currentUser = sessionStore((state) => state.currentUser);
  const activeOrg = currentUser?.activeOrganization;
  const organizationId = activeOrg?.id;
  const slug = activeOrg?.slug;
  const permissions = activeOrg?.permissions ?? [];

  const canManageMarketplace =
    permissions.length === 0 ||
    permissions.includes('organization:marketplace:manage') ||
    permissions.includes('applications:review');
  const canUpdateProfile =
    permissions.length === 0 || permissions.includes('organization:update');

  const taxonomyQuery = usePlatformSubjectsTaxonomyQuery();
  const profileQuery = useOrganizationPublicProfileQuery(slug);
  const appSettingsQuery = useTeacherApplicationSettingsQuery(organizationId);
  const updateSettingsMutation =
    useUpdateApplicationSettingsMutation(organizationId);
  const updateProfileMutation = useUpdateOrganizationProfileMutation(
    organizationId,
    slug,
  );

  const orgSubjectsQuery = useQuery({
    queryKey: ['organizations', organizationId, 'subjects', 'active'],
    queryFn: async () => {
      const res = await apiClient.get<OrgSubjectRecord[]>(
        `/organizations/${organizationId}/subjects`,
        { params: { activeOnly: 'true' } },
      );
      return Array.isArray(res.data) ? res.data : [];
    },
    enabled: Boolean(organizationId),
  });

  const orgPlansQuery = useQuery({
    queryKey: ['organizations', organizationId, 'subscription-plans', 'active'],
    queryFn: async () => {
      const res = await apiClient.get<OrgPlanRecord[]>(
        `/orgs/${organizationId}/subscription-plans`,
        { params: { activeOnly: 'true' } },
      );
      return Array.isArray(res.data) ? res.data : [];
    },
    enabled: Boolean(organizationId),
  });

  const createSubjectMutation = useMutation({
    mutationFn: async (body: {
      name: string;
      platformSubjectId?: string;
      description?: string;
    }) => {
      if (!organizationId) throw new Error('Missing organization');
      const res = await apiClient.post(
        `/organizations/${organizationId}/subjects`,
        body,
      );
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['organizations', organizationId, 'subjects'],
      });
      void appSettingsQuery.refetch();
    },
  });

  const createPlanMutation = useMutation({
    mutationFn: async (body: {
      subjectId: string;
      name: string;
      description?: string;
      priceAmount: number;
      currency: string;
      billingInterval: 'monthly' | 'quarterly' | 'annually';
      lessonsPerInterval: number;
    }) => {
      if (!organizationId) throw new Error('Missing organization');
      const res = await apiClient.post(
        `/orgs/${organizationId}/subscription-plans`,
        body,
      );
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['organizations', organizationId, 'subscription-plans'],
      });
      void appSettingsQuery.refetch();
      void queryClient.invalidateQueries({
        queryKey: ['marketplace', 'organizations'],
      });
    },
  });

  const [activeTab, setActiveTab] = useState<'enrollment' | 'hiring'>(
    'enrollment',
  );
  const [draft, setDraft] = useState<ProfileDraft>({});
  const [imageMetaNote, setImageMetaNote] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Inline Subject creation state (inside Step 2 & Hiring setup)
  const [selectedPlatformSubjectId, setSelectedPlatformSubjectId] =
    useState<string>('');
  const [customSubjectName, setCustomSubjectName] = useState('');

  // Inline Tuition Plan creation state (inside Step 2)
  const [planSubjectId, setPlanSubjectId] = useState<string>('');
  const [planName, setPlanName] = useState('');
  const [planDescription, setPlanDescription] = useState('');
  const [planPriceAmount, setPlanPriceAmount] = useState('25000');
  const [planCurrency, setPlanCurrency] = useState('NGN');
  const [planInterval, setPlanInterval] = useState<
    'monthly' | 'quarterly' | 'annually'
  >('monthly');
  const [planLessonsCount, setPlanLessonsCount] = useState('8');

  // FAQ builder state
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');

  // Teacher Hiring Subjects selection draft
  const [hiringSelectionDraft, setHiringSelectionDraft] = useState<
    string[] | null
  >(null);

  const orgSubjects = useMemo(
    () => orgSubjectsQuery.data ?? [],
    [orgSubjectsQuery.data],
  );
  const orgPlans = useMemo(
    () => orgPlansQuery.data ?? [],
    [orgPlansQuery.data],
  );

  if (!activeOrg) {
    return (
      <div className="rounded-xl border border-border bg-muted/20 p-6 text-sm text-muted-foreground">
        Select or create an organization to configure your Eduvia Marketplace
        listing and hiring setup.
      </div>
    );
  }

  const profile = profileQuery.data;
  const settings = appSettingsQuery.data;
  const setupStatus = settings?.setupStatus;

  const name = draft.name ?? profile?.name ?? activeOrg.name ?? '';
  const description = draft.description ?? profile?.description ?? '';
  const coverImageUrl =
    draft.coverImageUrl !== undefined
      ? draft.coverImageUrl
      : (profile?.coverImageUrl ?? null);
  const websiteUrl = draft.websiteUrl ?? profile?.websiteUrl ?? '';
  const contactEmail = draft.contactEmail ?? profile?.contactEmail ?? '';
  const country = draft.country ?? profile?.country ?? 'NG';
  const marketplaceFaqs =
    draft.marketplaceFaqs ?? profile?.marketplaceFaqs ?? [];

  const marketplaceListed =
    settings?.marketplaceListed ?? profile?.marketplaceListed ?? false;
  const acceptingTeachers =
    settings?.acceptingTeachers ?? profile?.acceptingTeachers ?? false;
  const savedHiringSubjectIds = settings?.acceptingTeachersFor ?? [];
  const selectedHiringSubjectIds =
    hiringSelectionDraft ?? savedHiringSubjectIds;

  const hasNameReady = setupStatus
    ? setupStatus.hasName
    : name.trim().length >= 2;
  const hasDescReady = setupStatus
    ? setupStatus.hasDescription
    : description.trim().length >= 20;
  const hasImageReady = setupStatus
    ? setupStatus.hasCoverImage
    : Boolean(coverImageUrl);
  const step1Complete = hasNameReady && hasDescReady && hasImageReady;

  const activePlansCount = setupStatus
    ? setupStatus.activePlansCount
    : orgPlans.length;
  const step2Complete = activePlansCount >= 1;

  const readyForEnrollment =
    setupStatus?.readyForStudentEnrollment ?? (step1Complete && step2Complete);
  const readyForHiring =
    (setupStatus?.readyForTeacherHiring ?? false) ||
    (readyForEnrollment && selectedHiringSubjectIds.length >= 1);

  const effectivePlanSubjectId = planSubjectId || orgSubjects[0]?.id || '';

  const handleImageSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const processed = await processShowcaseImage(file);
      setDraft((prev) => ({ ...prev, coverImageUrl: processed.dataUrl }));
      setImageMetaNote(
        `Verified ${processed.sourceWidth}×${processed.sourceHeight}px → optimized ${TARGET_COVER_WIDTH}×${TARGET_COVER_HEIGHT}px (16:9). Click "Save Academy Profile & Image" below to persist.`,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Invalid cover image.',
      );
    }
  };

  const handleAddFaq = () => {
    const q = newFaqQ.trim();
    const a = newFaqA.trim();
    if (!q || !a) return;
    setDraft((prev) => ({
      ...prev,
      marketplaceFaqs: [
        ...(prev.marketplaceFaqs ?? marketplaceFaqs),
        { question: q, answer: a },
      ],
    }));
    setNewFaqQ('');
    setNewFaqA('');
  };

  const handleRemoveFaq = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      marketplaceFaqs: (prev.marketplaceFaqs ?? marketplaceFaqs).filter(
        (_, i) => i !== index,
      ),
    }));
  };

  const handleSaveStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (name.trim().length < 2) {
      setErrorMessage('Academy name must be at least 2 characters.');
      return;
    }
    if (description.trim().length < 20) {
      setErrorMessage(
        'Please write an academy description of at least 20 characters explaining what your academy teaches.',
      );
      return;
    }
    if (!coverImageUrl) {
      setErrorMessage(
        `Please upload a landscape showcase image (min ${MIN_COVER_WIDTH}×${MIN_COVER_HEIGHT}px) describing what your organization does.`,
      );
      return;
    }

    updateProfileMutation.mutate(
      {
        name: name.trim(),
        description: description.trim(),
        coverImageUrl,
        marketplaceFaqs,
        websiteUrl: websiteUrl.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
        country: country.trim().toUpperCase() || undefined,
      },
      {
        onSuccess: () => {
          setDraft({});
          setImageMetaNote(null);
          setStatusMessage(
            'Step 1 saved! Now ensure at least one active tuition plan is published in Step 2.',
          );
        },
        onError: (err) => {
          setErrorMessage(
            readErrorMessage(err, 'Could not save academy profile.'),
          );
        },
      },
    );
  };

  const handleCreateSubject = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const catalogMatch = (taxonomyQuery.data ?? []).find(
      (s) => s.id === selectedPlatformSubjectId,
    );
    const finalName = customSubjectName.trim() || catalogMatch?.name || '';
    if (!finalName) {
      setErrorMessage('Choose a platform subject or enter a subject name.');
      return;
    }

    createSubjectMutation.mutate(
      {
        name: finalName,
        platformSubjectId: catalogMatch?.id,
        description: catalogMatch?.description ?? undefined,
      },
      {
        onSuccess: (created: { id?: string }) => {
          setCustomSubjectName('');
          setSelectedPlatformSubjectId('');
          if (created?.id) setPlanSubjectId(created.id);
          setStatusMessage(`Added subject "${finalName}" to your academy.`);
        },
        onError: (err) => {
          setErrorMessage(readErrorMessage(err, 'Could not create subject.'));
        },
      },
    );
  };

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!effectivePlanSubjectId) {
      setErrorMessage('Add or select an academy subject first.');
      return;
    }
    if (planName.trim().length < 2) {
      setErrorMessage('Enter a clear tuition plan name.');
      return;
    }
    const price = Number(planPriceAmount);
    const lessons = Number(planLessonsCount);
    if (!Number.isFinite(price) || price <= 0) {
      setErrorMessage('Enter a valid positive tuition price.');
      return;
    }
    if (!Number.isFinite(lessons) || lessons < 1) {
      setErrorMessage('Lessons per billing cycle must be at least 1.');
      return;
    }

    createPlanMutation.mutate(
      {
        subjectId: effectivePlanSubjectId,
        name: planName.trim(),
        description: planDescription.trim() || undefined,
        priceAmount: Math.round(price),
        currency: planCurrency.trim().toUpperCase() || 'NGN',
        billingInterval: planInterval,
        lessonsPerInterval: Math.round(lessons),
      },
      {
        onSuccess: () => {
          setPlanName('');
          setPlanDescription('');
          setStatusMessage(
            'Tuition plan published! Your academy is now eligible for public Marketplace enrollment.',
          );
        },
        onError: (err) => {
          setErrorMessage(
            readErrorMessage(err, 'Could not create tuition plan.'),
          );
        },
      },
    );
  };

  const handleToggleMarketplaceListed = (next: boolean) => {
    setErrorMessage(null);
    setStatusMessage(null);
    updateSettingsMutation.mutate(
      { marketplaceListed: next },
      {
        onSuccess: (updated) => {
          void profileQuery.refetch();
          setStatusMessage(
            updated.marketplaceListed
              ? 'Your academy is now LIVE on the Eduvia Marketplace for student enrollment.'
              : 'Your academy has been hidden from the public Marketplace.',
          );
        },
        onError: (err) => {
          setErrorMessage(
            readErrorMessage(err, 'Could not update marketplace visibility.'),
          );
        },
      },
    );
  };

  const toggleHiringSubject = (subjectId: string) => {
    const current = new Set(selectedHiringSubjectIds);
    if (current.has(subjectId)) {
      current.delete(subjectId);
    } else {
      current.add(subjectId);
    }
    setHiringSelectionDraft(Array.from(current));
  };

  const handleSaveHiringAndToggle = (enableHiring?: boolean) => {
    setErrorMessage(null);
    setStatusMessage(null);

    const targetHiringState =
      enableHiring !== undefined ? enableHiring : acceptingTeachers;

    if (targetHiringState && selectedHiringSubjectIds.length === 0) {
      setErrorMessage(
        'Select at least one subject your academy is hiring teachers for.',
      );
      return;
    }

    updateSettingsMutation.mutate(
      {
        acceptingTeachersFor: selectedHiringSubjectIds,
        ...(enableHiring !== undefined
          ? { acceptingTeachers: enableHiring }
          : {}),
      },
      {
        onSuccess: (updated) => {
          setHiringSelectionDraft(null);
          void profileQuery.refetch();
          setStatusMessage(
            updated.acceptingTeachers
              ? `Teacher applications are now OPEN for ${updated.acceptingTeachersFor.length} selected subject(s).`
              : 'Saved hiring subject selections (teacher applications currently paused).',
          );
        },
        onError: (err) => {
          setErrorMessage(
            readErrorMessage(err, 'Could not update teacher hiring setup.'),
          );
        },
      },
    );
  };

  const isLoading =
    appSettingsQuery.isLoading ||
    profileQuery.isLoading ||
    orgSubjectsQuery.isLoading ||
    orgPlansQuery.isLoading;

  return (
    <div className="space-y-7 max-w-4xl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/50 pb-5">
        <div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
            Academy Marketplace Setup
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Complete the required steps below before opening{' '}
            <strong className="text-foreground">{activeOrg.name}</strong> to
            student enrollments and independent teacher applications.
          </p>
        </div>

        {marketplaceListed && (
          <Link
            to={academyDetailRoute(slug || activeOrg.id)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            <span>View public academy page</span>
            <ExternalLink className="size-3.5 text-muted-foreground" />
          </Link>
        )}
      </div>

      {/* Global Feedback Alerts */}
      {statusMessage && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 flex items-center gap-2">
          <Check className="size-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive flex items-start gap-2">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Checklist Overview Strip */}
      {isLoading ? (
        <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>Checking academy marketplace readiness…</span>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border/70 bg-card/50 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold">
              {step1Complete ? (
                <CheckCircle2 className="size-4 text-emerald-600" />
              ) : (
                <Circle className="size-4 text-muted-foreground" />
              )}
              <span>1. Identity &amp; 16:9 Image</span>
            </div>
            <p className="text-[11px] text-muted-foreground pl-6">
              {step1Complete
                ? 'Name, description, and showcase cover saved.'
                : 'Add name, 20+ char bio, and 16:9 cover image.'}
            </p>
          </div>

          <div className="rounded-xl border border-border/70 bg-card/50 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold">
              {step2Complete ? (
                <CheckCircle2 className="size-4 text-emerald-600" />
              ) : (
                <Circle className="size-4 text-muted-foreground" />
              )}
              <span>2. Tuition Plans ({activePlansCount})</span>
            </div>
            <p className="text-[11px] text-muted-foreground pl-6">
              {step2Complete
                ? 'Active tuition plan(s) ready for parent enrollment.'
                : 'Create at least 1 active tuition plan.'}
            </p>
          </div>

          <div className="rounded-xl border border-border/70 bg-card/50 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold">
              {acceptingTeachers ? (
                <CheckCircle2 className="size-4 text-emerald-600" />
              ) : (
                <Users className="size-4 text-muted-foreground" />
              )}
              <span>3. Teacher Hiring ({selectedHiringSubjectIds.length})</span>
            </div>
            <p className="text-[11px] text-muted-foreground pl-6">
              {!readyForEnrollment
                ? 'Complete Steps 1 & 2 first to unlock.'
                : selectedHiringSubjectIds.length > 0
                  ? `${selectedHiringSubjectIds.length} hiring subject(s) selected.`
                  : 'Pick subjects you are hiring teachers for.'}
            </p>
          </div>
        </div>
      )}

      {/* Guided Tabs: Student Enrollment Flow vs Teacher Marketplace Hiring Flow */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as 'enrollment' | 'hiring')}
      >
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="enrollment" className="text-xs font-semibold">
            <Store className="size-3.5 mr-1.5" />
            Student Enrollment Setup
          </TabsTrigger>
          <TabsTrigger value="hiring" className="text-xs font-semibold">
            <Users className="size-3.5 mr-1.5" />
            Teacher Hiring Setup
          </TabsTrigger>
        </TabsList>

        {/* TRACK 1: STUDENT ENROLLMENT SETUP */}
        <TabsContent value="enrollment" className="space-y-8 pt-4">
          {/* Step 1: Profile + Required Showcase Image */}
          <form
            onSubmit={handleSaveStep1}
            className="space-y-5 rounded-xl border border-border/70 bg-card/40 p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  Step 1 · Academy Name, Description &amp; Showcase Cover Image
                </h3>
              </div>
              <Badge variant={step1Complete ? 'default' : 'outline'}>
                {step1Complete ? 'Completed' : 'Required'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="mp-name" className="text-xs">
                  Organization Name *
                </Label>
                <Input
                  id="mp-name"
                  value={name}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, name: e.target.value }))
                  }
                  disabled={!canUpdateProfile}
                  className="h-9 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mp-country" className="text-xs">
                  Country Code (2-letter)
                </Label>
                <Input
                  id="mp-country"
                  maxLength={2}
                  value={country}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      country: e.target.value.toUpperCase(),
                    }))
                  }
                  disabled={!canUpdateProfile}
                  className="h-9 text-sm uppercase"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mp-desc" className="text-xs">
                What Your Organization Does * (min 20 characters)
              </Label>
              <Textarea
                id="mp-desc"
                rows={4}
                value={description}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, description: e.target.value }))
                }
                disabled={!canUpdateProfile}
                placeholder="Explain your academy's teaching methodology, subjects taught, typical class sizes, and student outcomes..."
                className="text-sm resize-none"
              />
            </div>

            {/* Mandatory 16:9 Showcase Image Upload */}
            <div className="space-y-2">
              <Label className="text-xs font-medium">
                Marketplace Showcase Image * (Landscape, min {MIN_COVER_WIDTH}×
                {MIN_COVER_HEIGHT}px — saved as {TARGET_COVER_WIDTH}×
                {TARGET_COVER_HEIGHT}px 16:9)
              </Label>

              <div className="grid gap-4 sm:grid-cols-12 items-start">
                <div className="sm:col-span-6 aspect-video overflow-hidden rounded-lg border border-dashed border-border bg-muted/30 flex items-center justify-center">
                  {coverImageUrl ? (
                    <img
                      src={coverImageUrl}
                      alt="Academy showcase preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="p-4 text-center space-y-1 text-muted-foreground">
                      <ImagePlus className="mx-auto size-6" />
                      <p className="text-xs">No showcase image uploaded yet</p>
                    </div>
                  )}
                </div>

                <div className="sm:col-span-6 space-y-2.5">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors">
                    <ImagePlus className="size-4 text-primary" />
                    <span>
                      {coverImageUrl
                        ? 'Replace Showcase Image'
                        : 'Upload Showcase Image'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      disabled={!canUpdateProfile}
                      onChange={handleImageSelected}
                    />
                  </label>

                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    This image represents your organization on marketplace search
                    cards and your academy profile gallery. Portrait or
                    low-resolution images below 800×450px are rejected
                    automatically.
                  </p>

                  {imageMetaNote && (
                    <p className="text-[11px] font-medium text-emerald-700">
                      {imageMetaNote}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="mp-email" className="text-xs">
                  Public Contact Email
                </Label>
                <Input
                  id="mp-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      contactEmail: e.target.value,
                    }))
                  }
                  disabled={!canUpdateProfile}
                  className="h-9 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mp-website" className="text-xs">
                  Website URL (Optional)
                </Label>
                <Input
                  id="mp-website"
                  type="url"
                  value={websiteUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      websiteUrl: e.target.value,
                    }))
                  }
                  disabled={!canUpdateProfile}
                  placeholder="https://youracademy.example"
                  className="h-9 text-sm"
                />
              </div>
            </div>

            {/* Optional Academy-Specific FAQs */}
            <div className="space-y-3 border-t border-border/50 pt-4">
              <Label className="text-xs font-semibold">
                Academy FAQs (shown on your public academy detail page)
              </Label>

              {marketplaceFaqs.length > 0 && (
                <div className="space-y-2">
                  {marketplaceFaqs.map((faq, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-2 rounded-lg border border-border/60 bg-background p-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-foreground">
                          {faq.question}
                        </p>
                        <p className="text-muted-foreground">{faq.answer}</p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleRemoveFaq(idx)}
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid gap-2 sm:grid-cols-12">
                <Input
                  value={newFaqQ}
                  onChange={(e) => setNewFaqQ(e.target.value)}
                  placeholder="Question (e.g. What ages do you tutor?)"
                  className="sm:col-span-5 h-8 text-xs"
                />
                <Input
                  value={newFaqA}
                  onChange={(e) => setNewFaqA(e.target.value)}
                  placeholder="Clear answer for parents or applicants"
                  className="sm:col-span-5 h-8 text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddFaq}
                  className="sm:col-span-2 h-8 text-xs"
                >
                  <Plus className="size-3.5 mr-1" />
                  Add FAQ
                </Button>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={!canUpdateProfile || updateProfileMutation.isPending}
                className="h-9 px-5 text-xs font-semibold"
              >
                {updateProfileMutation.isPending ? (
                  <>
                    <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                    Saving…
                  </>
                ) : (
                  'Save Academy Profile & Image'
                )}
              </Button>
            </div>
          </form>

          {/* Step 2: Subjects & Tuition Plans (at least 1 active tuition plan required) */}
          <div className="space-y-5 rounded-xl border border-border/70 bg-card/40 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="size-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  Step 2 · Available Subjects &amp; Tuition Plans ({activePlansCount})
                </h3>
              </div>
              <Badge variant={step2Complete ? 'default' : 'outline'}>
                {step2Complete ? 'Completed' : 'At least 1 plan required'}
              </Badge>
            </div>

            {/* Active Tuition Plans List */}
            {orgPlans.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {orgPlans.map((plan) => {
                  const subName =
                    orgSubjects.find((s) => s.id === plan.subjectId)?.name ??
                    'Subject';
                  return (
                    <div
                      key={plan.id}
                      className="rounded-lg border border-border/70 bg-background p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground">
                          {plan.name}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {subName}
                        </Badge>
                      </div>
                      <p className="text-sm font-bold text-emerald-700">
                        {plan.currency} {plan.priceAmount.toLocaleString()} /{' '}
                        {plan.billingInterval}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {plan.lessonsPerInterval} lessons per{' '}
                        {plan.billingInterval}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick Add Subject if academy has none yet (or wants more) */}
            <form
              onSubmit={handleCreateSubject}
              className="rounded-lg border border-border/60 bg-background p-4 space-y-3"
            >
              <p className="text-xs font-semibold flex items-center gap-1.5">
                <BookOpen className="size-3.5 text-primary" />
                <span>Add an Academy Subject ({orgSubjects.length} active)</span>
              </p>
              <div className="grid gap-2.5 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <Select
                    value={selectedPlatformSubjectId}
                    onValueChange={(val) =>
                      setSelectedPlatformSubjectId(val ?? '')
                    }
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Choose platform subject…" />
                    </SelectTrigger>
                    <SelectContent>
                      {(taxonomyQuery.data ?? []).map((ps) => (
                        <SelectItem key={ps.id} value={ps.id} className="text-xs">
                          {ps.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-5">
                  <Input
                    value={customSubjectName}
                    onChange={(e) => setCustomSubjectName(e.target.value)}
                    placeholder="Or custom subject label (optional)"
                    className="h-9 text-xs"
                  />
                </div>
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={createSubjectMutation.isPending}
                  className="sm:col-span-2 h-9 text-xs"
                >
                  {createSubjectMutation.isPending ? 'Adding…' : 'Add Subject'}
                </Button>
              </div>
            </form>

            {/* Quick Add Tuition Plan */}
            <form
              onSubmit={handleCreatePlan}
              className="rounded-lg border border-border/60 bg-background p-4 space-y-3"
            >
              <p className="text-xs font-semibold">Create Tuition Plan</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-[11px]">Subject *</Label>
                  <Select
                    value={effectivePlanSubjectId}
                    onValueChange={(val) => setPlanSubjectId(val ?? '')}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {orgSubjects.map((sub) => (
                        <SelectItem key={sub.id} value={sub.id} className="text-xs">
                          {sub.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Plan Name *</Label>
                  <Input
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                    placeholder="e.g. Standard Monthly Cohort"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[11px]">Currency</Label>
                    <Input
                      value={planCurrency}
                      maxLength={3}
                      onChange={(e) =>
                        setPlanCurrency(e.target.value.toUpperCase())
                      }
                      className="h-9 text-xs uppercase"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">Price *</Label>
                    <Input
                      type="number"
                      min={1}
                      value={planPriceAmount}
                      onChange={(e) => setPlanPriceAmount(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[11px]">Billing Interval</Label>
                    <Select
                      value={planInterval}
                      onValueChange={(val) =>
                        val &&
                        setPlanInterval(
                          val as 'monthly' | 'quarterly' | 'annually',
                        )
                      }
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monthly" className="text-xs">
                          Monthly
                        </SelectItem>
                        <SelectItem value="quarterly" className="text-xs">
                          Quarterly
                        </SelectItem>
                        <SelectItem value="annually" className="text-xs">
                          Annually
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">Lessons / Cycle *</Label>
                    <Input
                      type="number"
                      min={1}
                      value={planLessonsCount}
                      onChange={(e) => setPlanLessonsCount(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
              </div>

              <Input
                value={planDescription}
                onChange={(e) => setPlanDescription(e.target.value)}
                placeholder="Optional short summary of what's included in this plan"
                className="h-9 text-xs"
              />

              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={
                    orgSubjects.length === 0 || createPlanMutation.isPending
                  }
                  className="h-9 px-4 text-xs font-semibold"
                >
                  {createPlanMutation.isPending
                    ? 'Creating Plan…'
                    : 'Create Tuition Plan'}
                </Button>
              </div>
            </form>
          </div>

          {/* Step 3: Publish Organization to Student Enrollment Marketplace */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-border/70 bg-card/50 p-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  Step 3 · Open Academy for Student Enrollment
                </h3>
                <Badge
                  variant="outline"
                  className={
                    marketplaceListed
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700'
                      : ''
                  }
                >
                  {marketplaceListed ? 'Publicly Listed' : 'Unlisted'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {readyForEnrollment
                  ? 'All enrollment requirements are complete. Parents can enroll children once published.'
                  : 'Complete Steps 1 and 2 above before publishing your academy on the marketplace.'}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {!readyForEnrollment && <Lock className="size-4 text-muted-foreground" />}
              <Switch
                checked={marketplaceListed}
                disabled={
                  !canManageMarketplace ||
                  !readyForEnrollment ||
                  updateSettingsMutation.isPending
                }
                onCheckedChange={handleToggleMarketplaceListed}
                aria-label="Publish academy for student enrollment"
              />
            </div>
          </div>
        </TabsContent>

        {/* TRACK 2: TEACHER MARKETPLACE HIRING SETUP */}
        <TabsContent value="hiring" className="space-y-6 pt-4">
          {!readyForEnrollment ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                <Lock className="size-4" />
                <span>Complete Student Enrollment Setup First</span>
              </div>
              <p className="text-xs leading-relaxed text-amber-900/90">
                Before opening your academy to independent teachers, you must
                first complete your public organization profile (name,
                description, 16:9 showcase image) and add at least one active
                tuition plan under Student Enrollment Setup.
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setActiveTab('enrollment')}
                className="text-xs font-semibold"
              >
                Go to Enrollment Setup
              </Button>
            </div>
          ) : (
            <div className="space-y-5 rounded-xl border border-border/70 bg-card/40 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Select Subjects You Are Hiring Teachers For
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Choose at least one active subject from your academy catalog
                    before enabling open teacher applications.
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={
                    acceptingTeachers
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700'
                      : ''
                  }
                >
                  {acceptingTeachers ? 'Hiring Open' : 'Applications Paused'}
                </Badge>
              </div>

              {orgSubjects.length > 0 ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {orgSubjects.map((subject) => {
                    const checked = selectedHiringSubjectIds.includes(
                      subject.id,
                    );
                    return (
                      <label
                        key={subject.id}
                        className={`flex items-start gap-3 rounded-lg border p-3.5 text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'border-emerald-600 bg-emerald-500/10'
                            : 'border-border bg-background hover:bg-muted/40'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleHiringSubject(subject.id)}
                          className="mt-0.5 size-4 accent-emerald-700"
                        />
                        <div className="space-y-0.5">
                          <span className="font-semibold text-foreground">
                            {subject.name}
                          </span>
                          {subject.description && (
                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                              {subject.description}
                            </p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No active subjects found yet. Add subjects under Student
                  Enrollment Setup first.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={
                    !canManageMarketplace || updateSettingsMutation.isPending
                  }
                  onClick={() => handleSaveHiringAndToggle(undefined)}
                  className="h-9 text-xs font-semibold"
                >
                  Save Selected Subjects
                </Button>

                {acceptingTeachers ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      !canManageMarketplace || updateSettingsMutation.isPending
                    }
                    onClick={() => handleSaveHiringAndToggle(false)}
                    className="h-9 text-xs font-semibold text-destructive border-destructive/40"
                  >
                    Pause Teacher Applications
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    disabled={
                      !canManageMarketplace ||
                      !readyForHiring ||
                      selectedHiringSubjectIds.length === 0 ||
                      updateSettingsMutation.isPending
                    }
                    onClick={() => handleSaveHiringAndToggle(true)}
                    className="h-9 px-5 text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800"
                  >
                    {updateSettingsMutation.isPending
                      ? 'Enabling…'
                      : 'Open to Teachers Marketplace'}
                  </Button>
                )}
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
