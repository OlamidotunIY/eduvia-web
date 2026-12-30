import { useMemo, useState } from "react";
import {
  Building2,
  Check,
  ChevronDown,
  Globe,
  Mail,
  Plus,
  Store,
  Users,
} from "lucide-react";
import {
  useOrganizationPublicProfileQuery,
  useSwitchOrganizationMutation,
} from "@/features/organization";
import { sessionStore, useCreateOrganizationDialog } from "@/shared/store";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { CountryFlag, getCountryName } from "@/shared/ui/country-flag";
import { stripRichTextToPlainText } from "@/shared/ui/rich-text-editor";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/shared/ui/sidebar";

const MAX_VISIBLE_ORGANIZATIONS = 3;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "OR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function OrganizationSwitcher() {
  const currentUser = sessionStore((state) => state.currentUser);
  const switchOrganization = useSwitchOrganizationMutation();
  const openCreateOrgDialog = useCreateOrganizationDialog((s) => s.open);

  const [menuOpen, setMenuOpen] = useState(false);
  const [showAllOrgs, setShowAllOrgs] = useState(false);
  const [requestedOrganizationId, setRequestedOrganizationId] = useState<
    string | null
  >(null);

  const organizations = useMemo(
    () => currentUser?.organizations ?? [],
    [currentUser?.organizations],
  );
  const activeOrganization = currentUser?.activeOrganization ?? organizations[0];

  const publicProfileQuery = useOrganizationPublicProfileQuery(
    menuOpen ? activeOrganization?.slug : undefined,
  );
  const profile = publicProfileQuery.data;

  // Keep the active organization visible in the top 3 slice so the active check mark is never hidden.
  const orderedOrganizations = useMemo(() => {
    if (!activeOrganization) return organizations;
    const activeIndex = organizations.findIndex(
      (org) => org.id === activeOrganization.id,
    );
    if (activeIndex <= 0) return organizations;
    return [
      organizations[activeIndex],
      ...organizations.slice(0, activeIndex),
      ...organizations.slice(activeIndex + 1),
    ];
  }, [activeOrganization, organizations]);

  if (!activeOrganization) return null;

  const isSwitching =
    switchOrganization.isPending ||
    (Boolean(requestedOrganizationId) &&
      requestedOrganizationId !== activeOrganization.id);

  const selectOrganization = (organizationId: string) => {
    if (organizationId === activeOrganization.id) return;
    switchOrganization.mutate(organizationId, {
      onSuccess: () => setRequestedOrganizationId(organizationId),
      onError: () => setRequestedOrganizationId(null),
    });
  };

  const hasOverflow = orderedOrganizations.length > MAX_VISIBLE_ORGANIZATIONS;
  const visibleOrganizations = showAllOrgs
    ? orderedOrganizations
    : orderedOrganizations.slice(0, MAX_VISIBLE_ORGANIZATIONS);
  const hiddenCount = Math.max(
    0,
    orderedOrganizations.length - MAX_VISIBLE_ORGANIZATIONS,
  );

  const activeRoleLabel =
    "roleName" in activeOrganization
      ? activeOrganization.roleName
      : activeOrganization.role;
  const activePlanName = currentUser?.activePlan?.name;
  const countryCode = profile?.country;
  const timezoneLabel = profile?.timezone || currentUser?.user.timezone;
  const contactEmail =
    profile?.publicContactEmail ||
    profile?.contactEmail ||
    currentUser?.user.email;
  const plainDescription = stripRichTextToPlainText(profile?.description);

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu
          open={menuOpen}
          onOpenChange={(nextOpen) => {
            setMenuOpen(nextOpen);
            if (!nextOpen) {
              setShowAllOrgs(false);
            }
          }}
        >
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="hover:!bg-transparent hover:!text-sidebar-foreground active:!bg-transparent active:!text-sidebar-foreground"
                disabled={isSwitching}
              />
            }
          >
            <Avatar className="rounded-md">
              {profile?.logoUrl && (
                <AvatarImage
                  src={profile.logoUrl}
                  alt={activeOrganization.name}
                />
              )}
              <AvatarFallback className="rounded-md bg-primary text-primary-foreground">
                <Building2 className="size-4" />
              </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">
                {activeOrganization.name}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {activeRoleLabel}
              </span>
            </div>
            <ChevronDown className="ml-auto size-4 text-muted-foreground" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="start"
            side="bottom"
            sideOffset={8}
            style={{
              width: "min(360px, calc(100vw - 1.5rem))",
              minWidth: "min(360px, calc(100vw - 1.5rem))",
            }}
            className="overflow-hidden rounded-xl p-0 shadow-lg"
          >
            {/* Active Organization Information Card */}
            <div className="bg-muted/35 p-3.5">
              <div className="flex items-start gap-3">
                <Avatar className="size-11 shrink-0 rounded-lg border border-border/60">
                  {profile?.logoUrl && (
                    <AvatarImage
                      src={profile.logoUrl}
                      alt={activeOrganization.name}
                      className="object-cover"
                    />
                  )}
                  <AvatarFallback className="rounded-lg bg-primary/12 text-xs font-bold text-primary">
                    {getInitials(activeOrganization.name)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {activeOrganization.name}
                    </p>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    @{activeOrganization.slug}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant="secondary"
                      className="h-5 px-1.5 text-[10px] font-medium capitalize"
                    >
                      {activeRoleLabel}
                    </Badge>
                    {activePlanName && (
                      <Badge
                        variant="outline"
                        className="h-5 px-1.5 text-[10px] font-medium capitalize"
                      >
                        {activePlanName} plan
                      </Badge>
                    )}
                    {profile && (
                      <Badge
                        variant="outline"
                        className={
                          profile.marketplaceListed
                            ? "h-5 border-emerald-500/40 bg-emerald-500/10 px-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300"
                            : "h-5 px-1.5 text-[10px] font-medium text-muted-foreground"
                        }
                      >
                        <Store className="mr-1 size-2.5" />
                        {profile.marketplaceListed
                          ? "Marketplace live"
                          : "Private workspace"}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              {plainDescription && (
                <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {plainDescription}
                </p>
              )}

              <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border/60 pt-2.5 text-[11px]">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Users className="size-3.5 shrink-0" />
                  <span className="truncate font-medium text-foreground">
                    {activeOrganization.memberCount}{" "}
                    {activeOrganization.memberCount === 1
                      ? "member"
                      : "members"}
                  </span>
                </div>

                {countryCode ? (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <CountryFlag
                      code={countryCode}
                      name={getCountryName(countryCode)}
                    />
                    <span className="truncate text-foreground">
                      {getCountryName(countryCode)}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Globe className="size-3.5 shrink-0" />
                    <span className="truncate text-foreground">
                      {profile?.status ? profile.status : "Active"}
                    </span>
                  </div>
                )}

                {timezoneLabel && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Globe className="size-3.5 shrink-0" />
                    <span className="truncate">{timezoneLabel}</span>
                  </div>
                )}

                {contactEmail && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Mail className="size-3.5 shrink-0" />
                    <span className="truncate">{contactEmail}</span>
                  </div>
                )}
              </div>
            </div>

            <DropdownMenuSeparator className="my-0" />

            {/* Slim Organization Switcher List (max 3 + overflow indicator) */}
            <div className="p-1.5">
              <DropdownMenuGroup>
                <div className="flex items-center justify-between px-2 py-1">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Switch organization
                  </span>
                  {hasOverflow && (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setShowAllOrgs((prev) => !prev);
                      }}
                      className="rounded px-1.5 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                    >
                      {showAllOrgs ? "Show less" : `+${hiddenCount}`}
                    </button>
                  )}
                </div>

                <div className="space-y-0.5">
                  {visibleOrganizations.map((organization) => {
                    const isActive = organization.id === activeOrganization.id;
                    return (
                      <DropdownMenuItem
                        key={organization.id}
                        disabled={isSwitching}
                        onClick={() => selectOrganization(organization.id)}
                        className="h-7 min-h-7 gap-2 rounded-md px-2 py-0.5 text-xs"
                      >
                        <Avatar className="size-5 shrink-0 rounded-sm">
                          <AvatarFallback className="rounded-sm bg-muted text-[10px] font-semibold text-muted-foreground">
                            {organization.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="flex-1 truncate font-medium">
                          {organization.name}
                        </span>
                        {isActive ? (
                          <Check className="size-3.5 shrink-0 text-primary" />
                        ) : null}
                      </DropdownMenuItem>
                    );
                  })}
                </div>
              </DropdownMenuGroup>

              {currentUser?.user.userType !== "parent" ? (
                <>
                  <DropdownMenuSeparator className="my-1.5" />

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 w-full justify-center gap-1.5 rounded-lg text-xs font-medium cursor-pointer"
                    onClick={() => {
                      setMenuOpen(false);
                      openCreateOrgDialog();
                    }}
                  >
                    <Plus className="size-3.5" />
                    <span>Create new organization</span>
                  </Button>
                </>
              ) : null}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
