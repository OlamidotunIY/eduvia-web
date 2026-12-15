import { ArrowLeft, Layers } from "lucide-react";
import { useState } from "react";
import { useCreateOrganizationDialog } from "@/shared/store";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import { CreateOrganizationNameStep } from "./create-organization-name-step";
import { CreateOrganizationStepHeader } from "./create-organization-step-header";
import { INITIAL_ORG_WIZARD_STEPS } from "./create-organization-steps";

export function CreateOrganizationModal() {
  const { isOpen, close } = useCreateOrganizationDialog();
  const [stepIndex, setStepIndex] = useState(0);
  const [organizationName, setOrganizationName] = useState("");

  const handleClose = () => {
    setStepIndex(0);
    setOrganizationName("");
    close();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent
        showCloseButton={false}
        className="fixed inset-0 top-0 left-0 translate-x-0 translate-y-0 w-screen h-dvh sm:h-dvh max-w-none sm:max-w-none max-h-none sm:max-h-none rounded-none border-0 ring-0 p-0 gap-0 overflow-hidden flex flex-col bg-background shadow-none"
      >
        <div className="sr-only">
          <DialogTitle>Create a new organization</DialogTitle>
          <DialogDescription>
            Set up your new organization workspace step by step.
          </DialogDescription>
        </div>

        <CreateOrganizationStepHeader
          steps={INITIAL_ORG_WIZARD_STEPS}
          currentStepIndex={stepIndex}
          onSelectStep={(nextIndex) => setStepIndex(nextIndex)}
          onClose={handleClose}
        />

        {stepIndex === 0 ? (
          <CreateOrganizationNameStep
            initialName={organizationName}
            onContinue={(validatedName) => {
              setOrganizationName(validatedName);
              setStepIndex(1);
            }}
            onCancel={handleClose}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Layers className="size-6" />
            </div>
            <h2 className="mt-5 font-heading text-2xl font-semibold text-foreground">
              {organizationName} — Ready for Step 2
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              The remaining onboarding steps (organization details, optional team
              invites, plan, and billing) will follow right here once we finalize
              which steps to include.
            </p>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="mt-6 gap-2"
              onClick={() => setStepIndex(0)}
            >
              <ArrowLeft className="size-4" />
              <span>Back to organization name</span>
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
