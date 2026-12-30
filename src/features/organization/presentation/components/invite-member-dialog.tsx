import { useForm } from '@tanstack/react-form';
import { Mail, UserPlus } from 'lucide-react';
import { useEffect } from 'react';
import { z } from 'zod';
import type { SendInvitationDto } from '@/shared/api/generated';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Field, FieldError, FieldLabel } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';

interface InviteMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSubmitting?: boolean;
  onSubmit: (input: SendInvitationDto) => void;
}

const TEAM_ROLE_OPTIONS = [
  {
    value: 'OrgAdmin',
    label: 'Organization Admin',
    hint: 'Full access to manage team, classrooms, billing, and settings.',
  },
  {
    value: 'AcademicCoordinator',
    label: 'Academic Coordinator',
    hint: 'Coordinates curriculum, schedules, classrooms, and teaching quality.',
  },
  {
    value: 'LeadTeacher',
    label: 'Lead Teacher',
    hint: 'Leads classes and oversees curriculum and teaching operations.',
  },
  {
    value: 'Teacher',
    label: 'Teacher',
    hint: 'Teaches assigned classrooms, lessons, and student assessments.',
  },
  {
    value: 'TeachingAssistant',
    label: 'Teaching Assistant',
    hint: 'Supports lessons, classroom materials, and student guidance.',
  },
] as const;

const inviteSchema = z.object({
  inviteeEmail: z.email('Please provide a valid email format.'),
  role: z.enum([
    'OrgAdmin',
    'AcademicCoordinator',
    'LeadTeacher',
    'Teacher',
    'TeachingAssistant',
  ]),
});

export function InviteMemberDialog({
  open,
  onOpenChange,
  isSubmitting,
  onSubmit,
}: InviteMemberDialogProps) {
  const form = useForm({
    defaultValues: {
      inviteeEmail: '',
      role: 'Teacher' as
        | 'OrgAdmin'
        | 'AcademicCoordinator'
        | 'LeadTeacher'
        | 'Teacher'
        | 'TeachingAssistant',
    },
    validators: {
      onSubmit: inviteSchema,
    },
    onSubmit: async ({ value }) => {
      onSubmit({
        inviteeEmail: value.inviteeEmail.trim(),
        role: value.role as SendInvitationDto['role'],
      });
    },
  });

  useEffect(() => {
    if (!open) {
      form.reset();
    }
  }, [open, form]);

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
                <UserPlus className="size-4" />
              </div>
              <DialogTitle className="text-lg font-semibold">
                Invite new member
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Send an invitation link to onboard a team member to your
              organization. To invite parents, use the Parents section.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <form.Field name="inviteeEmail">
              {(field) => (
                <Field>
                  <FieldLabel
                    htmlFor="member-email"
                    className="text-xs font-medium"
                  >
                    Email address <span className="text-destructive">*</span>
                  </FieldLabel>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                    <Input
                      id="member-email"
                      name={field.name}
                      type="email"
                      placeholder="name@organization.edu"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      className="pl-9 bg-background/50 border-border/70"
                      autoFocus
                    />
                  </div>
                  <FieldError errors={field.state.meta.errors} />
                </Field>
              )}
            </form.Field>

            <form.Field name="role">
              {(field) => (
                <Field>
                  <FieldLabel
                    htmlFor="member-role"
                    className="text-xs font-medium"
                  >
                    Assigned Role <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Select
                    value={field.state.value}
                    onValueChange={(val) =>
                      val &&
                      field.handleChange(
                        val as
                          | 'OrgAdmin'
                          | 'AcademicCoordinator'
                          | 'LeadTeacher'
                          | 'Teacher'
                          | 'TeachingAssistant',
                      )
                    }
                  >
                    <SelectTrigger
                      id="member-role"
                      className="w-full bg-background/50 border-border/70"
                    >
                      <SelectValue placeholder="Select team role" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border">
                      {TEAM_ROLE_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground">
                    {TEAM_ROLE_OPTIONS.find((o) => o.value === field.state.value)
                      ?.hint ??
                      'Members receive permissions matching their assigned role upon accepting the invitation.'}
                  </p>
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
            <form.Subscribe selector={(s) => s.values.inviteeEmail.trim()}>
              {(emailVal) => (
                <Button
                  type="submit"
                  size="sm"
                  className="bg-emerald-500 hover:bg-emerald-600 text-white font-medium shadow-xs"
                  disabled={isSubmitting || !emailVal}
                >
                  {isSubmitting ? 'Sending invite...' : 'Send invitation'}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
