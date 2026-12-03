import { ExternalLink, Globe2 } from "lucide-react";
import type { MarketplaceOrganizationDetail } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

interface AcademyContactDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  org: MarketplaceOrganizationDetail;
  isTeacher: boolean;
  onEnrollShortcut: () => void;
}

export function AcademyContactDialog({
  open,
  onOpenChange,
  org,
  isTeacher,
  onEnrollShortcut,
}: AcademyContactDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-background text-foreground">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">
            Connect with {org.name}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Reach out to the academy administrator or open an enrollment /
            teacher conversation.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2 text-sm">
          <div className="rounded-lg border border-border bg-muted/40 p-3.5 space-y-1">
            <p className="text-xs font-semibold text-muted-foreground">
              Country &amp; Hours
            </p>
            <p className="font-medium text-foreground flex items-center gap-1.5">
              <Globe2 className="size-4 text-emerald-700 dark:text-emerald-400" />
              {org.country} ({org.timezone})
            </p>
          </div>
          {org.websiteUrl && (
            <a
              href={org.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5 font-medium text-emerald-700 dark:text-emerald-400 hover:bg-muted/70"
            >
              <span>Academy Website</span>
              <ExternalLink className="size-4" />
            </a>
          )}
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          {!isTeacher && org.plans.length > 0 && (
            <Button
              type="button"
              size="sm"
              className="bg-foreground text-background hover:bg-foreground/90"
              onClick={() => {
                onOpenChange(false);
                onEnrollShortcut();
              }}
            >
              Enroll a Child
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
