import type { AiDelegationMode, AiDelegationPolicy } from "@/shared/domain";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

interface DrawerDelegationPoliciesProps {
  policies: AiDelegationPolicy[];
  onChangePolicy: (category: string, mode: AiDelegationMode) => void;
}

export function DrawerDelegationPolicies({
  policies,
  onChangePolicy,
}: DrawerDelegationPoliciesProps) {
  return (
    <div className="border-b bg-muted/20 p-3 space-y-2">
      <p className="text-xs font-semibold">AI Action Delegation Policies</p>
      {policies.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No custom policies configured yet.
        </p>
      ) : (
        policies.map((policy) => (
          <div
            key={policy.id}
            className="flex items-center justify-between gap-2 text-xs"
          >
            <span className="truncate font-medium">{policy.category}</span>
            <Select
              value={policy.mode}
              onValueChange={(val) => {
                if (val) {
                  onChangePolicy(policy.category, val as AiDelegationMode);
                }
              }}
            >
              <SelectTrigger className="h-7 w-36 text-xs">
                <SelectValue>{policy.modeLabel()}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="always_ask" className="text-xs">
                  Always ask
                </SelectItem>
                <SelectItem value="pre_authorized" className="text-xs">
                  Pre-authorized
                </SelectItem>
                <SelectItem value="restricted_autonomous" className="text-xs">
                  Autonomous
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        ))
      )}
    </div>
  );
}
