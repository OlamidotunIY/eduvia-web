import { useState, useMemo, useEffect } from "react";
import {
  Award,
  Bell,
  CalendarCheck2,
  CalendarClock,
  Camera,
  ChevronRight,
  Clock,
  Cpu,
  CreditCard,
  Grid,
  KeyRound,
  Landmark,
  Palette,
  Receipt,
  Search,
  ShieldCheck,
  Tag,
  User,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "cn";
import { sessionStore } from "@/shared/store";
import { useFeatureAccess } from "@/shared/composites/rbac";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { useSettingsDialog } from "../../application/use-settings-dialog";
import type { SettingsSectionId } from "../../domain/settings.types";

// Panels
import { GeneralProfilePanel } from "./panels/general-profile-panel";
import { EducatorProfilePanel } from "./panels/educator-profile-panel";
import { SecurityPanel } from "./panels/security-panel";
import { PaymentMethodsPanel } from "./panels/payment-methods-panel";
import { BillingPanel } from "./panels/billing-panel";
import { NotificationSettingsPanel } from "./panels/notifications-panel";
import { AppearancePanel } from "./panels/appearance-panel";
import { LearningBoardPanel } from "./panels/learning-board-panel";
import { AudioVideoPanel } from "./panels/audio-video-panel";
import { FamilyPreferencesPanel } from "./panels/family-panel";
import { TeacherPayoutsPanel } from "./panels/teacher-payouts-panel";
import { TeacherAvailabilityPanel } from "./panels/teacher-availability-panel";
import { TeacherBookingPolicyPanel } from "./panels/teacher-booking-policy-panel";
import { OrgSchedulingPanel } from "./panels/org-scheduling-panel";
import { OrgPoliciesPanel } from "./panels/org-policies-panel";
import { OrgSubscriptionPanel } from "./panels/org-subscription-panel";
import { OrgPaymentMethodsPanel } from "./panels/org-payment-methods-panel";
import { OrgTuitionPlansPanel } from "./panels/org-tuition-plans-panel";
import { OrgWalletPayoutsPanel } from "./panels/org-wallet-payouts-panel";
import { OrgInvoicesRefundsPanel } from "./panels/org-invoices-refunds-panel";

interface SettingsNavGroup {
  title: string;
  items: {
    id: SettingsSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    description: string;
    badge?: string;
  }[];
}

function normalizeLegacySection(section: SettingsSectionId): SettingsSectionId {
  if (section === "teaching") return "teacher-payouts";
  if (section === "ai-tokens" || section === "org-billing") {
    return "org-subscription";
  }
  return section;
}

export function SettingsDialog() {
  const { isOpen, closeSettings, activeSection, setActiveSection } =
    useSettingsDialog();
  const currentUser = sessionStore((state) => state.currentUser);
  const access = useFeatureAccess();
  const userRole = currentUser?.user?.userType ?? "parent";
  const activeOrg = currentUser?.activeOrganization ?? null;

  const [searchFilter, setSearchFilter] = useState("");
  const normalizedSection = normalizeLegacySection(activeSection);

  const navigationGroups = useMemo<SettingsNavGroup[]>(() => {
    const groups: SettingsNavGroup[] = [
      {
        title: "Account",
        items: [
          {
            id: "profile",
            label: "General Profile",
            icon: User,
            description: "Personal details, avatar, and localization",
          },
          {
            id: "security",
            label: "Security & Access",
            icon: KeyRound,
            description: "Passwords, 2FA, and active sessions",
          },
        ],
      },
      {
        title: "Preferences",
        items: [
          {
            id: "notifications",
            label: "Notifications",
            icon: Bell,
            description: "Lesson alerts, digests, and email triggers",
          },
          {
            id: "appearance",
            label: "Appearance & Theme",
            icon: Palette,
            description: "Color mode, display density, and motion",
          },
        ],
      },
    ];

    if (userRole === "teacher") {
      groups.push({
        title: "Educator & Teaching",
        items: [
          {
            id: "teacher-profile",
            label: "Educator Profile",
            icon: Award,
            description:
              "Personal bio, qualifications, accomplishments, and career record",
          },
          {
            id: "teacher-availability",
            label: "My Availability",
            icon: CalendarClock,
            description: "Weekly teaching hours and open booking slots",
          },
          {
            id: "teacher-booking-policy",
            label: "Booking Policy",
            icon: CalendarCheck2,
            description: "Personal lesson caps, prep buffer, and approval rules",
          },
          {
            id: "teacher-payouts",
            label: "Payouts",
            icon: Landmark,
            description: "Educator settlement schedule and payout reference",
          },
          {
            id: "learning-board",
            label: "Learning Board",
            icon: Grid,
            description: "Canvas surface, grid, and smart ink defaults",
          },
          {
            id: "audio-video",
            label: "Audio & Video",
            icon: Camera,
            description:
              "Microphone, noise suppression, and speaker settings",
          },
        ],
      });
    }

    if (activeOrg && (userRole === "teacher" || userRole === "admin")) {
      const orgItems: SettingsNavGroup["items"] = [];

      if (access.canView("org.schedulingAutomation")) {
        orgItems.push({
          id: "org-scheduling",
          label: "Scheduling & Automation",
          icon: Clock,
          description:
            "Default lesson duration, buffer time, and booking automations",
        });
      }

      if (access.canView("org.policies")) {
        orgItems.push({
          id: "org-policies",
          label: "Policies",
          icon: ShieldCheck,
          description:
            "Booking notice, cancellation windows, no-show, and report SLAs",
        });
      }

      if (access.canView("org.billing.subscription")) {
        orgItems.push({
          id: "org-subscription",
          label: "Subscription & AI Quota",
          icon: Cpu,
          description: "Organization SaaS tier, seats, AI quota, and top-ups",
        });
      }

      if (access.canView("org.billing.paymentMethods")) {
        orgItems.push({
          id: "org-payment-methods",
          label: "Billing & Payment Methods",
          icon: CreditCard,
          description: "Organization saved cards and Stripe billing portal",
        });
      }

      if (access.canView("org.billing.tuitionPlans")) {
        orgItems.push({
          id: "org-tuition-plans",
          label: "Tuition Plans",
          icon: Tag,
          description: "Parent tuition packages and pricing tiers",
        });
      }

      if (access.canView("org.billing.walletPayouts")) {
        orgItems.push({
          id: "org-wallet-payouts",
          label: "Wallet & Payouts",
          icon: Wallet,
          description: "Tuition wallet balance, escrow holds, and withdrawals",
        });
      }

      if (access.canView("org.billing.invoicesRefunds")) {
        orgItems.push({
          id: "org-invoices-refunds",
          label: "Invoices & Refunds",
          icon: Receipt,
          description: "Organization billing invoices, receipts, and refunds",
        });
      }

      if (orgItems.length > 0) {
        groups.push({
          title: "Organization",
          items: orgItems,
        });
      }
    }

    if (userRole === "parent") {
      groups.push(
        {
          title: "Tuition & Payments",
          items: [
            {
              id: "payment-methods",
              label: "Payment Methods",
              icon: CreditCard,
              description: "Saved cards, currency, and tuition autopay",
            },
            {
              id: "billing",
              label: "Tuition Billing",
              icon: Receipt,
              description: "Tuition plans, receipts, and invoice history",
            },
          ],
        },
        {
          title: "Family & Oversight",
          items: [
            {
              id: "family",
              label: "Family & Children",
              icon: Users,
              description:
                "Parental approvals, recording playback, and digests",
            },
          ],
        },
      );
    }

    if (userRole === "student") {
      groups.push({
        title: "Classroom & Board",
        items: [
          {
            id: "learning-board",
            label: "Learning Board",
            icon: Grid,
            description: "Canvas surface, grid, and accessibility settings",
          },
          {
            id: "audio-video",
            label: "Audio & Video",
            icon: Camera,
            description: "Microphone, camera, and speaker settings",
          },
        ],
      });
    }

    return groups;
  }, [activeOrg, userRole, access]);

  const filteredGroups = useMemo(() => {
    if (!searchFilter.trim()) return navigationGroups;
    const query = searchFilter.toLowerCase();
    return navigationGroups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            item.label.toLowerCase().includes(query) ||
            item.description.toLowerCase().includes(query),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [navigationGroups, searchFilter]);

  const [mobileView, setMobileView] = useState<"nav" | "content">("nav");

  useEffect(() => {
    if (isOpen) {
      setMobileView("nav");
    }
  }, [isOpen]);

  const activeItem = useMemo(() => {
    for (const group of navigationGroups) {
      const found = group.items.find((i) => i.id === normalizedSection);
      if (found) return found;
    }
    return null;
  }, [navigationGroups, normalizedSection]);

  useEffect(() => {
    if (isOpen && !activeItem) {
      setActiveSection("profile");
    }
  }, [isOpen, activeItem, setActiveSection]);

  const renderPanel = () => {
    const safeSection = activeItem ? normalizedSection : "profile";
    switch (safeSection) {
      case "profile":
        return <GeneralProfilePanel />;
      case "teacher-profile":
        return <EducatorProfilePanel />;
      case "teacher-availability":
        return <TeacherAvailabilityPanel />;
      case "teacher-booking-policy":
        return <TeacherBookingPolicyPanel />;
      case "teacher-payouts":
        return <TeacherPayoutsPanel />;
      case "security":
        return <SecurityPanel />;
      case "org-scheduling":
        return <OrgSchedulingPanel />;
      case "org-policies":
        return <OrgPoliciesPanel />;
      case "org-subscription":
        return <OrgSubscriptionPanel />;
      case "org-payment-methods":
        return <OrgPaymentMethodsPanel />;
      case "org-tuition-plans":
        return <OrgTuitionPlansPanel />;
      case "org-wallet-payouts":
        return <OrgWalletPayoutsPanel />;
      case "org-invoices-refunds":
        return <OrgInvoicesRefundsPanel />;
      case "payment-methods":
        return <PaymentMethodsPanel />;
      case "billing":
        return <BillingPanel />;
      case "notifications":
        return <NotificationSettingsPanel />;
      case "appearance":
        return <AppearancePanel />;
      case "learning-board":
        return <LearningBoardPanel />;
      case "audio-video":
        return <AudioVideoPanel />;
      case "family":
        return <FamilyPreferencesPanel />;
      default:
        return <GeneralProfilePanel />;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && closeSettings()}>
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-full h-full max-h-full sm:w-[90%]  sm:max-w-[90%] sm:h-[90%] sm:max-h-[90%] top-0 left-0 translate-x-0 translate-y-0 sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 p-0! gap-0 overflow-hidden flex flex-col rounded-none sm:rounded-2xl border-0 sm:border border-border/80 bg-background shadow-2xl"
      >
        <div className="sr-only">
          <DialogTitle>Account Settings</DialogTitle>
          <DialogDescription>
            Manage profile, security, teaching preferences, and organization settings.
          </DialogDescription>
        </div>

        <div className="flex flex-1 min-h-0 overflow-hidden">
          <aside
            className={cn(
              "w-full md:w-64 lg:w-72 shrink-0 border-r border-border/60 bg-muted/10 flex flex-col h-full overflow-hidden transition-all",
              mobileView === "content" ? "hidden md:flex" : "flex",
            )}
          >
            <div className="p-3.5 border-b border-border/40 shrink-0">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <Input
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Filter settings..."
                  className="h-8.5 pl-8 text-xs sm:text-sm bg-background/80"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4 scrollbar-thin">
              {filteredGroups.map((group) => (
                <div key={group.title} className="space-y-1">
                  <p className="px-2.5 text-xs font-semibold tracking-wider text-muted-foreground/80 uppercase">
                    {group.title}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = normalizedSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveSection(item.id);
                            setMobileView("content");
                          }}
                          className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-left text-xs sm:text-sm transition-colors group cursor-pointer ${
                            isActive
                              ? "bg-primary/15 text-primary font-semibold shadow-2xs"
                              : "text-muted-foreground hover:bg-muted/60 hover:text-foreground font-medium"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <Icon
                              className={`size-4 shrink-0 transition-colors ${
                                isActive
                                  ? "text-primary"
                                  : "text-muted-foreground group-hover:text-foreground"
                              }`}
                            />
                            <span className="truncate">{item.label}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {item.badge && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-primary/20 text-primary font-semibold">
                                {item.badge}
                              </span>
                            )}
                            <ChevronRight className="size-4 text-muted-foreground/40 md:hidden" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          <main
            className={cn(
              "flex-1 min-w-0 h-full overflow-y-auto p-4 sm:p-6 md:p-8 lg:p-10 scrollbar-thin bg-background",
              mobileView === "nav" ? "hidden md:block" : "block",
            )}
          >
            <div className="animate-in fade-in-50 duration-150">
              {renderPanel()}
            </div>
          </main>
        </div>
      </DialogContent>
    </Dialog>
  );
}
