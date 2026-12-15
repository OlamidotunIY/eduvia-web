import { ArrowRight, Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";

interface CreateOrganizationNameStepProps {
  initialName: string;
  onContinue: (name: string) => void;
  onCancel: () => void;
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
        className="pointer-events-none absolute top-1/2 left-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-3xl"
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative flex w-full max-w-lg flex-col items-center space-y-6 text-center"
      >
        <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles className="size-3.5" />
          <span>Welcome to Eduvia Organizations</span>
        </div>

        <div className="space-y-2.5">
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Give your organization a name
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            This is the name educators, parents, and students will see across
            classrooms, lesson reports, and your academy workspace. You can
            always refine it later.
          </p>
        </div>

        <Field data-invalid={showError} className="w-full pt-2 text-left">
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

        <div className="flex w-full items-center justify-center gap-3 pt-1">
          <Button
            type="button"
            variant="ghost"
            size="lg"
            className="h-11 px-5 text-muted-foreground"
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="lg"
            className="h-11 gap-2 px-7 font-semibold"
          >
            <span>Continue</span>
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}
