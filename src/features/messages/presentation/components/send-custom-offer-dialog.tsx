/**
 * Purpose:
 *   Admin-only modal allowing organization owners/admins to author and send a
 *   Custom Tuition/Enrollment Offer directly inside a parent chat room.
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { messagesApi } from "../../infrastructure/rest/messages.api";

interface SendCustomOfferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orgId: string;
  conversationId: string;
  parentUserId: string;
  onCreated: () => void;
}

export function SendCustomOfferDialog({
  open,
  onOpenChange,
  orgId,
  conversationId,
  parentUserId,
  onCreated,
}: SendCustomOfferDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [classroomId, setClassroomId] = useState("");
  const [priceMajor, setPriceMajor] = useState("100");
  const [currency, setCurrency] = useState("CAD");
  const [billingInterval, setBillingInterval] = useState("monthly");
  const [lessonsPerWeek, setLessonsPerWeek] = useState("2");
  const [isWaived, setIsWaived] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const classroomsQuery = useQuery({
    queryKey: ["org-classrooms-for-offer", orgId],
    queryFn: async () => {
      const res = await apiClient.get<Array<{ id: string; name: string }>>(
        `/orgs/${orgId}/classrooms`,
      );
      return Array.isArray(res.data) ? res.data : [];
    },
    enabled: Boolean(open && orgId),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !classroomId) {
      setError("Title and classroom are required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const parsedAmount = Math.max(0, Math.round(Number(priceMajor || 0) * 100));
      await messagesApi.createCustomOffer({
        orgId,
        conversationId,
        parentUserId,
        classroomId,
        title: title.trim(),
        description: description.trim() || undefined,
        priceAmount: isWaived ? 0 : parsedAmount,
        currency,
        billingInterval,
        lessonsPerWeek: Math.max(1, Number(lessonsPerWeek) || 1),
        isWaived,
      });
      setTitle("");
      setDescription("");
      setClassroomId("");
      onCreated();
      onOpenChange(false);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to send custom offer.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send Custom Offer</DialogTitle>
          <DialogDescription>
            Create a tailored enrollment & tuition offer directly inside this conversation.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="offer-title" className="text-xs">Offer title</Label>
            <Input
              id="offer-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Grade 10 Math — 2x Weekly"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Classroom</Label>
            <Select
              value={classroomId}
              onValueChange={(v) => setClassroomId(v ?? "")}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select classroom..." />
              </SelectTrigger>
              <SelectContent>
                {(classroomsQuery.data ?? []).map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
            <span className="text-xs font-medium">Waive tuition ($0)</span>
            <Switch checked={isWaived} onCheckedChange={setIsWaived} />
          </div>

          {!isWaived ? (
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="offer-price" className="text-xs">Amount</Label>
                <Input
                  id="offer-price"
                  type="number"
                  min={0}
                  step="0.01"
                  value={priceMajor}
                  onChange={(e) => setPriceMajor(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="offer-currency" className="text-xs">Currency</Label>
                <Input
                  id="offer-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  maxLength={8}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Interval</Label>
                <Select
                  value={billingInterval}
                  onValueChange={(v) => setBillingInterval(v ?? "monthly")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="term">Term</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="offer-lpw" className="text-xs">Lessons per week</Label>
            <Input
              id="offer-lpw"
              type="number"
              min={1}
              max={14}
              value={lessonsPerWeek}
              onChange={(e) => setLessonsPerWeek(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="offer-desc" className="text-xs">Notes (optional)</Label>
            <Input
              id="offer-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Schedule details or discount notes..."
            />
          </div>

          {error ? <p className="text-xs text-destructive">{error}</p> : null}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Sending..." : "Send Offer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
