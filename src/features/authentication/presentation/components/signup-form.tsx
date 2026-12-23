import { useForm } from "@tanstack/react-form";
import { Building2, Eye, EyeOff, Loader2, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { COUNTRY_OPTIONS, type CountryOption } from "@/shared/lib/countries";
import { extractErrorMessage } from "@/shared/lib/errors";
import { Button } from "@/shared/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/shared/ui/combobox";
import { CountryFlag } from "@/shared/ui/country-flag";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { InputGroupAddon } from "@/shared/ui/input-group";
import {
  saveAuthFlowMode,
  saveAuthReturnTo,
  savePreferredOnboardingRole,
  saveSignupCountry,
  useEmailRegistrationMutation,
} from "../../application";
import { signupSchema } from "../schemas/auth.schemas";
import { AuthErrorBanner } from "./auth-error-banner";
import {
  parsePendingInviteContext,
  type ResolvedInviteContext,
} from "./pending-invite-banner";

const ROLE_OPTIONS = [
  {
    value: "teacher" as const,
    title: "Teacher / Academy",
    description: "Teach live classes or launch your academy.",
    icon: Building2,
  },
  {
    value: "parent" as const,
    title: "Parent / Guardian",
    description: "Enroll children and monitor progress.",
    icon: Users,
  },
];

interface SignupFormProps {
  inviteContext?: ResolvedInviteContext | null;
}

export function SignupForm({ inviteContext }: SignupFormProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const registrationMutation = useEmailRegistrationMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const roleParam = searchParams.get("role");
  const modeParam = searchParams.get("mode");
  const returnToParam = searchParams.get("returnTo");
  const parsedInvite = parsePendingInviteContext(returnToParam);
  const lockedInviteRole: "teacher" | "parent" | null =
    inviteContext?.role ??
    (parsedInvite?.kind === "parent"
      ? "parent"
      : roleParam === "parent"
        ? "parent"
        : roleParam === "teacher" && parsedInvite
          ? "teacher"
          : null);
  const initialRole: "teacher" | "parent" =
    lockedInviteRole ??
    (roleParam === "parent"
      ? "parent"
      : roleParam === "teacher" || modeParam === "create_org"
        ? "teacher"
        : "teacher");

  const form = useForm({
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      country: "NG",
      role: initialRole,
    },
    validators: {
      onSubmit: signupSchema,
    },
    onSubmit: async ({ value }) => {
      const effectiveRole = lockedInviteRole ?? value.role;
      setErrorMessage(null);
      savePreferredOnboardingRole(effectiveRole);
      saveSignupCountry(value.country);
      if (returnToParam) {
        saveAuthReturnTo(returnToParam);
      }
      if (modeParam === "create_org") {
        saveAuthFlowMode("create_org");
      }

      try {
        const result = await registrationMutation.mutateAsync({
          firstName: value.firstName.trim(),
          lastName: value.lastName.trim(),
          email: value.email.trim(),
          password: value.password,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          ...(parsedInvite
            ? {
                inviteToken: parsedInvite.token,
                inviteKind: parsedInvite.kind,
              }
            : {}),
        });

        navigate(
          `${APP_ROUTES.VERIFY_EMAIL}?request=${encodeURIComponent(result.registrationRequestId)}&continuation=${encodeURIComponent(result.registrationContinuation)}&email=${encodeURIComponent(value.email.trim())}`,
        );
      } catch (error) {
        setErrorMessage(
          extractErrorMessage(
            error,
            "Unable to start registration. Please try again.",
          ),
        );
      }
    },
  });

  useEffect(() => {
    if (lockedInviteRole) {
      form.setFieldValue("role", lockedInviteRole);
    }
  }, [form, lockedInviteRole]);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
      noValidate
    >
      <FieldGroup className="gap-4">
        <AuthErrorBanner error={errorMessage ? new Error(errorMessage) : null} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <form.Field name="firstName">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched &&
                field.state.meta.errors.length > 0;
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor="signup-first-name">
                    First name<span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input
                    id="signup-first-name"
                    name={field.name}
                    autoComplete="given-name"
                    placeholder="First name"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-invalid={isInvalid}
                  />
                  <FieldError errors={field.state.meta.errors} />
                </Field>
              );
            }}
          </form.Field>

          <form.Field name="lastName">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched &&
                field.state.meta.errors.length > 0;
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor="signup-last-name">
                    Last name<span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input
                    id="signup-last-name"
                    name={field.name}
                    autoComplete="family-name"
                    placeholder="Last name"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-invalid={isInvalid}
                  />
                  <FieldError errors={field.state.meta.errors} />
                </Field>
              );
            }}
          </form.Field>
        </div>

        <form.Field name="email">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor="signup-email">
                  Email<span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="signup-email"
                  name={field.name}
                  type="email"
                  autoComplete="email"
                  placeholder="Email"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={isInvalid}
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="password">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && field.state.meta.errors.length > 0;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor="signup-password">
                  Password<span className="text-destructive">*</span>
                </FieldLabel>
                <div className="relative">
                  <Input
                    id="signup-password"
                    name={field.name}
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Password"
                    className="pr-10"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-invalid={isInvalid}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
                <FieldDescription className="text-xs">
                  Password should be at least 8 characters.
                </FieldDescription>
                <FieldError errors={field.state.meta.errors} />
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="country">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && field.state.meta.errors.length > 0;
            const selectedCountry =
              COUNTRY_OPTIONS.find(
                (option) => option.code === field.state.value,
              ) ?? null;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor="signup-country">
                  Country / Region<span className="text-destructive">*</span>
                </FieldLabel>
                <Combobox
                  items={COUNTRY_OPTIONS}
                  value={selectedCountry}
                  onValueChange={(nextCountry) => {
                    if (nextCountry) {
                      field.handleChange(nextCountry.code);
                    }
                  }}
                  itemToStringLabel={(item) => item.name}
                  itemToStringValue={(item) => item.code}
                  isItemEqualToValue={(a, b) => a.code === b.code}
                >
                  <ComboboxInput
                    id="signup-country"
                    placeholder="Select your country or region"
                    className="w-full"
                    aria-invalid={isInvalid}
                  >
                    <InputGroupAddon align="inline-start">
                      <CountryFlag
                        code={selectedCountry?.code ?? field.state.value}
                        name={selectedCountry?.name}
                      />
                    </InputGroupAddon>
                  </ComboboxInput>
                  <ComboboxContent>
                    <ComboboxEmpty>No country found.</ComboboxEmpty>
                    <ComboboxList>
                      {(item: CountryOption) => (
                        <ComboboxItem key={item.code} value={item}>
                          <CountryFlag code={item.code} name={item.name} />
                          <span className="truncate">{item.name}</span>
                        </ComboboxItem>
                      )}
                    </ComboboxList>
                  </ComboboxContent>
                </Combobox>
                <FieldError errors={field.state.meta.errors} />
              </Field>
            );
          }}
        </form.Field>

        {!lockedInviteRole && (
          <form.Field name="role">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && field.state.meta.errors.length > 0;
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel>
                    Your role<span className="text-destructive">*</span>
                  </FieldLabel>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {ROLE_OPTIONS.map((option) => {
                      const Icon = option.icon;
                      const selected = field.state.value === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => field.handleChange(option.value)}
                          className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                            selected
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "border-border bg-card hover:bg-muted/40"
                          }`}
                        >
                          <div className="flex w-full items-center gap-2">
                            <Icon
                              className={`size-4 ${
                                selected
                                  ? "text-primary"
                                  : "text-muted-foreground"
                              }`}
                            />
                            <span className="text-sm font-medium text-foreground">
                              {option.title}
                            </span>
                          </div>
                          <span className="text-xs leading-snug text-muted-foreground">
                            {option.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <FieldError errors={field.state.meta.errors} />
                </Field>
              );
            }}
          </form.Field>
        )}

        <Button
          type="submit"
          className="mt-1 h-10 w-full font-semibold"
          disabled={registrationMutation.isPending}
        >
          {registrationMutation.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Creating account...
            </>
          ) : (
            "Create account"
          )}
        </Button>
      </FieldGroup>
    </form>
  );
}
