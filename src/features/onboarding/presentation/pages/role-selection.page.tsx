import { GraduationCap, Loader2, School } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { refreshAuthSession } from '@/shared/api';
import { APP_ROUTES } from '@/shared/constant/routes.constants';
import { authStore, globalLoadingStore, sessionStore } from '@/shared/store';
import { Button } from '@/shared/ui/button';
import {
  consumePreferredOnboardingRole,
  refreshCurrentUser,
  resolvePostAuthDestination,
} from '@/features/authentication';
import { useCompleteOnboardingMutation } from '../../application';

export function RoleSelectionPage() {
  const navigate = useNavigate();
  const currentUser = sessionStore((state) => state.currentUser);
  const completeOnboarding = useCompleteOnboardingMutation();
  const [preferredRole] = useState(() => consumePreferredOnboardingRole());
  const [selectedRole, setSelectedRole] = useState<'teacher' | 'parent' | null>(
    preferredRole,
  );

  const complete = (userType: 'teacher' | 'parent') => {
    if (!currentUser || completeOnboarding.isPending) return;
    setSelectedRole(userType);

    globalLoadingStore.getState().show({
      title: `Setting up your ${userType} workspace`,
      subtitle: 'Saving your role and updating your access credentials…',
      steps: [
        { label: `Saving ${userType} role`, status: 'active' },
        { label: 'Refreshing access credentials', status: 'pending' },
        { label: 'Loading your profile', status: 'pending' },
      ],
    });

    completeOnboarding.mutate(
      {
        userType,
        firstName: currentUser.user.firstName,
        lastName: currentUser.user.lastName,
        timezone:
          currentUser.user.timezone ||
          Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      {
        onSuccess: async () => {
          try {
            globalLoadingStore.getState().show({
              title: `Setting up your ${userType} workspace`,
              subtitle: 'Updating your session permissions…',
              steps: [
                { label: `Saving ${userType} role`, status: 'done' },
                { label: 'Refreshing access credentials', status: 'active' },
                { label: 'Loading your profile', status: 'pending' },
              ],
            });
            await refreshAuthSession();

            globalLoadingStore.getState().show({
              title: `Setting up your ${userType} workspace`,
              subtitle: 'Loading your updated Eduvia profile…',
              steps: [
                { label: `Saving ${userType} role`, status: 'done' },
                { label: 'Refreshing access credentials', status: 'done' },
                { label: 'Loading your profile', status: 'active' },
              ],
            });
            const updatedUser = await refreshCurrentUser();

            globalLoadingStore.getState().hide();
            navigate(resolvePostAuthDestination(updatedUser), { replace: true });
          } catch {
            globalLoadingStore.getState().hide();
            setSelectedRole(null);
          }
        },
        onError: () => {
          globalLoadingStore.getState().hide();
          setSelectedRole(null);
        },
      },
    );
  };

  return (
    <section className="mx-auto max-w-2xl py-10">
      <div className="mb-8">
        <p className="text-sm font-medium text-primary">Welcome to Eduvia</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold">
          How will you use Eduvia?
        </h1>
        <p className="mt-3 text-muted-foreground">
          Choose your role to configure the right workspace. You can complete your
          profile later.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          className="rounded-xl border bg-card p-6 text-left transition-colors hover:border-primary hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-60"
          onClick={() => complete('teacher')}
          disabled={completeOnboarding.isPending}
        >
          <div className="mb-5 flex items-center justify-between">
            <School className="size-7 text-primary" />
            {completeOnboarding.isPending && selectedRole === 'teacher' && (
              <Loader2 className="size-5 animate-spin text-primary" />
            )}
          </div>
          <h2 className="text-lg font-semibold">I’m a teacher</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Create your tutoring organization or apply to an organization that is
            hiring.
          </p>
        </button>

        <button
          type="button"
          className="rounded-xl border bg-card p-6 text-left transition-colors hover:border-primary hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-60"
          onClick={() => complete('parent')}
          disabled={completeOnboarding.isPending}
        >
          <div className="mb-5 flex items-center justify-between">
            <GraduationCap className="size-7 text-primary" />
            {completeOnboarding.isPending && selectedRole === 'parent' && (
              <Loader2 className="size-5 animate-spin text-primary" />
            )}
          </div>
          <h2 className="text-lg font-semibold">I’m a parent</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Manage your children’s learning, schedules, and progress in one place.
          </p>
        </button>
      </div>

      {completeOnboarding.error && (
        <p className="mt-5 text-sm text-destructive">
          {completeOnboarding.error instanceof Error
            ? completeOnboarding.error.message
            : 'We could not save your role. Please try again.'}
        </p>
      )}

      <Button
        className="mt-8"
        variant="ghost"
        disabled={completeOnboarding.isPending}
        onClick={() => {
          authStore.getState().clear();
          sessionStore.getState().clearCurrentUser();
          navigate(APP_ROUTES.LOGIN, { replace: true });
        }}
      >
        Sign out instead
      </Button>
    </section>
  );
}
