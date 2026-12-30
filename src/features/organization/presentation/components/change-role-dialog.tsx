import { useForm } from '@tanstack/react-form';
import { ShieldAlert } from 'lucide-react';
import { useEffect } from 'react';
import type { OrganizationMemberRecord } from '@/shared/domain';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Field, FieldLabel } from '@/shared/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';

interface ChangeRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: OrganizationMemberRecord | null;
  isSubmitting?: boolean;
  onSubmit: (newRole: string) => void;
}

export function ChangeRoleDialog({
  open,
  onOpenChange,
  member,
  isSubmitting,
  onSubmit,
}: ChangeRoleDialogProps) {
  const form = useForm({
    defaultValues: {
      role: member?.role || 'Teacher',
    },
    onSubmit: async ({ value }) => {
      onSubmit(value.role);
    },
  });

  useEffect(() => {
    if (member?.role) {
      form.setFieldValue('role', member.role);
    }
  }, [member, form]);

  if (!member) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border/80">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <DialogHeader className="gap-1.5 pb-2">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <ShieldAlert className="size-4" />
              </div>
              <DialogTitle className="text-lg font-semibold">
                Change member role
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Update organization access permissions and administrative
              capabilities for this member.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <div className="p-3 rounded-lg bg-background/60 border border-border/60 space-y-1">
              <p className="text-xs font-medium text-foreground">
                {member.displayName}
              </p>
              {member.email && (
                <p className="text-xs text-muted-foreground">{member.email}</p>
              )}
            </div>

            <form.Field name="role">
              {(field) => (
                <Field>
                  <FieldLabel
                    htmlFor="change-role-select"
                    className="text-xs font-medium"
                  >
                    New Role
                  </FieldLabel>
                  <Select
                    value={field.state.value}
                    onValueChange={(val) =>
                      field.handleChange(val ?? 'Teacher')
                    }
                  >
                    <SelectTrigger
                      id="change-role-select"
                      className="w-full bg-background/50 border-border/70"
                    >
                      <SelectValue placeholder="Select new role" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border">
                      <SelectItem value="OrgOwner">Owner</SelectItem>
                      <SelectItem value="OrgAdmin">Admin</SelectItem>
                      <SelectItem value="AcademicCoordinator">
                        Academic coordinator
                      </SelectItem>
                      <SelectItem value="LeadTeacher">Lead teacher</SelectItem>
                      <SelectItem value="Teacher">Teacher</SelectItem>
                      <SelectItem value="TeachingAssistant">
                        Teaching assistant
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              )}
            </form.Field>
          </div>

          <DialogFooter className="pt-3 gap-2 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              className="bg-emerald-500 hover:bg-emerald-600 text-white font-medium shadow-xs"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving changes...' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
