import { useEffect, useState } from "react";
import {
  Camera,
  Check,
  Globe,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { refreshCurrentUser } from "@/features/authentication";
import { sessionStore } from "@/shared/store";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Badge } from "@/shared/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  useUpdateUserSettingsMutation,
  useUserSettingsQuery,
} from "../../../application/use-user-settings";
import { settingsApi } from "../../../infrastructure/settings.api";

export function GeneralProfilePanel() {
  const currentUser = sessionStore((state) => state.currentUser);
  const user = currentUser?.user;
  const settingsQuery = useUserSettingsQuery();
  const updateSettings = useUpdateUserSettingsMutation();

  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [email] = useState(user?.email ?? "");
  const [phone, setPhone] = useState("");
  const [timezone, setTimezone] = useState(user?.timezone ?? "UTC");
  const [language, setLanguage] = useState("en");
  const [currency, setCurrency] = useState("USD");
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (!settingsQuery.data) return;
    setPhone(settingsQuery.data.phoneNumber ?? "");
    setTimezone(settingsQuery.data.timezone || user?.timezone || "UTC");
    setLanguage(settingsQuery.data.locale || "en");
    if (settingsQuery.data.paymentMethods?.defaultCurrency) {
      setCurrency(settingsQuery.data.paymentMethods.defaultCurrency);
    }
  }, [settingsQuery.data, user?.timezone]);

  const fullName = [firstName, lastName].filter(Boolean).join(" ");
  const initials =
    [firstName, lastName]
      .filter(Boolean)
      .map((n) => n.charAt(0).toUpperCase())
      .join("") || "U";

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await Promise.all([
      settingsApi.updateProfile({ firstName, lastName }),
      updateSettings.mutateAsync({
        phoneNumber: phone || null,
        timezone,
        locale: language,
        paymentMethods: {
          ...(settingsQuery.data?.paymentMethods ?? {}),
          defaultCurrency: currency,
        },
      }),
    ]);
    await refreshCurrentUser();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-8 w-full">
      {/* Header */}
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          General Profile
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Manage your personal information, contact email, and regional
          preferences.
        </p>
      </div>

      {/* Avatar / Photo section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border/40">
        <div className="flex items-center gap-4">
          <div className="relative group">
            <Avatar className="size-16 sm:size-20 rounded-2xl ring-2 ring-border shadow-xs">
              <AvatarImage src={user?.image ?? undefined} alt={fullName} />
              <AvatarFallback className="rounded-2xl bg-primary text-primary-foreground font-semibold text-lg sm:text-xl">
                {initials}
              </AvatarFallback>
            </Avatar>
            <button
              type="button"
              className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
              title="Change avatar"
            >
              <Camera className="size-3.5" />
            </button>
          </div>
          <div>
            <h3 className="font-medium text-sm text-foreground">{fullName}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              JPG, PNG or WEBP up to 5MB. Recommended ratio 1:1.
            </p>
            <div className="flex items-center gap-2 mt-2">
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
              >
                Upload New
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="h-7 text-xs text-muted-foreground hover:text-destructive"
              >
                Remove
              </Button>
            </div>
          </div>
        </div>

        <Badge
          variant="outline"
          className="h-6 w-fit text-[11px] font-medium border-primary/30 bg-primary/10 text-primary capitalize"
        >
          Role: {user?.userType || "Parent"}
        </Badge>
      </div>

      {/* Name and Basic Info */}
      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <User className="size-4 text-primary" />
          <span>Personal Details</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="first-name"
              className="text-xs font-medium text-muted-foreground"
            >
              First Name
            </Label>
            <Input
              id="first-name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="h-9 text-xs"
              placeholder="e.g. Alex"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="last-name"
              className="text-xs font-medium text-muted-foreground"
            >
              Last Name
            </Label>
            <Input
              id="last-name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="h-9 text-xs"
              placeholder="e.g. Johnson"
              required
            />
          </div>
        </div>
      </div>

      {/* Contact Information */}
      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Mail className="size-4 text-primary" />
          <span>Contact Information</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="email"
                className="text-xs font-medium text-muted-foreground"
              >
                Email Address
              </Label>
              <span className="flex items-center gap-1 text-[11px] text-primary font-medium">
                <ShieldCheck className="size-3" />
                Verified
              </span>
            </div>
            <Input
              id="email"
              type="email"
              value={email}
              disabled
              className="h-9 text-xs bg-muted/40 cursor-not-allowed opacity-80"
            />
            <p className="text-[11px] text-muted-foreground">
              Used for lesson notifications, receipts, and authentication.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="phone"
              className="text-xs font-medium text-muted-foreground"
            >
              Phone Number
            </Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-9 pl-9 text-xs"
                placeholder="+234 800 000 0000"
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              For urgent SMS lesson reminders and security alerts.
            </p>
          </div>
        </div>
      </div>

      {/* Regional & Localization */}
      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Globe className="size-4 text-primary" />
          <span>Localization & Regional Preferences</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="timezone"
              className="text-xs font-medium text-muted-foreground"
            >
              Timezone
            </Label>
            <Select value={timezone} onValueChange={(v) => v && setTimezone(v)}>
              <SelectTrigger id="timezone" className="h-9 w-full text-xs">
                <SelectValue placeholder="Select timezone" />
              </SelectTrigger>
              <SelectContent>
                {(settingsQuery.data?.catalog?.timezones ?? []).map((item) => (
                  <SelectItem
                    key={item.value}
                    value={item.value}
                    className="text-xs"
                  >
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">
              All lesson calendars and session times display in this timezone.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="language"
              className="text-xs font-medium text-muted-foreground"
            >
              Display Language
            </Label>
            <Select value={language} onValueChange={(v) => v && setLanguage(v)}>
              <SelectTrigger id="language" className="h-9 w-full text-xs">
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                {(settingsQuery.data?.catalog?.languages ?? []).map((item) => (
                  <SelectItem
                    key={item.value}
                    value={item.value}
                    className="text-xs"
                  >
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="currency"
              className="text-xs font-medium text-muted-foreground"
            >
              Preferred Currency
            </Label>
            <Select value={currency} onValueChange={(v) => v && setCurrency(v)}>
              <SelectTrigger id="currency" className="h-9 w-full text-xs">
                <SelectValue placeholder="Select currency" />
              </SelectTrigger>
              <SelectContent>
                {(settingsQuery.data?.catalog?.currencies ?? []).map((item) => (
                  <SelectItem
                    key={item.value}
                    value={item.value}
                    className="text-xs"
                  >
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between pt-2">
        <div>
          {savedSuccess && (
            <span className="flex items-center gap-1.5 text-xs text-primary font-medium animate-in fade-in">
              <Check className="size-3.5" />
              Profile settings saved successfully!
            </span>
          )}
        </div>
        <Button
          type="submit"
          size="sm"
          className="h-9 px-5 text-xs font-semibold"
        >
          Save Changes
        </Button>
      </div>
    </form>
  );
}
