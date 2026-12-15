import { ArrowRight, Building2, CheckCircle2, Globe, Sparkles } from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";

interface CreateOrganizationNameStepProps {
  initialName: string;
  onContinue: (name: string) => void;
  onCancel: () => void;
}

function toPreviewInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "EA";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

function toPreviewSlug(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "your-academy";
}

export function CreateOrganizationNameStep({
  initialName,
  onContinue,
  onCancel,
}: CreateOrganizationNameStepProps) {
  const [name, setName] = useState(initialName);
  const [touched, setTouched] = useState(false);

  const trimmed = name.trim();
  const validationError =
    trimmed.length === 0
      ? "Enter your organization name to continue."
      : trimmed.length < 2
        ? "Organization name must be at least 2 characters."
        : null;
  const showError = touched && Boolean(validationError);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (validationError) return;
    onContinue(trimmed);
  };

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-y-auto px-6 py-12 sm:px-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-primary/5 blur-3xl"
      />

      <div className="relative grid w-full max-w-4xl items-center gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Left: Welcome & Name Input */}
        <form onSubmit={handleSubmit} noValidate className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" />
            <span>Welcome to Eduvia Organizations</span>
          </div>

          <div className="space-y-2.5">
            <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Give your organization a name
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              This is the name educators, parents, and students will see across
              classrooms, lesson reports, and your academy workspace. You can
              always refine it later.
            </p>
          </div>

          <Field data-invalid={showError} className="pt-1">
            <FieldLabel htmlFor="wizard-org-name" className="text-sm font-medium">
              Organization name
            </FieldLabel>
            <Input
              id="wizard-org-name"
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              onBlur={() => setTouched(true)}
              placeholder="e.g. Apex STEM Academy"
              className="h-12 text-base"
              aria-invalid={showError}
            />
            {showError && (
              <FieldError errors={[{ message: validationError ?? undefined }]} />
            )}
          </Field>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              type="submit"
              size="lg"
              className="h-11 gap-2 px-6 font-semibold"
            >
              <span>Continue</span>
              <ArrowRight className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="h-11 px-4 text-muted-foreground"
              onClick={onCancel}
            >
              Cancel
            </Button>
          </div>
        </form>

        {/* Right: Live Workspace Preview Card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-border/80 bg-card/70 p-6 shadow-sm backdrop-blur-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Workspace preview
            </p>

            <div className="mt-4 flex items-center gap-3.5 rounded-xl border border-border/70 bg-background p-4">
              <Avatar className="size-12 shrink-0 rounded-xl">
                <AvatarFallback className="rounded-xl bg-primary text-sm font-bold text-primary-foreground">
                  {trimmed ? toPreviewInitials(trimmed) : <Building2 className="size-5" />}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold text-foreground">
                  {trimmed || "Your Organization Name"}
                </p>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Globe className="size-3.5 shrink-0" />
                  <span className="truncate">
                    eduvia.name.ng/academies/{toPreviewSlug(name)}
                  </span>
                </div>
              </div>
            </div>

            <ul className="mt-5 space-y-2.5 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                <span>Dedicated organization workspace &amp; RBAC roles</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                <span>Live collaborative boards, scheduling &amp; reports</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                <span>Optional marketplace profile, team &amp; billing setup</span>
              </li>
            </ul>

            <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-3.5 text-[11px] text-muted-foreground">
              <span>Your role</span>
              <Badge variant="secondary" className="font-medium">
                Owner
              </Badge>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
