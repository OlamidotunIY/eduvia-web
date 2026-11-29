import { Check, Cpu, Loader2, Sparkles, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiClient } from '@/shared/api';
import { sessionStore, useTeacherPlansDialog } from '@/shared/store';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { Switch } from '@/shared/ui/switch';
import { Textarea } from '@/shared/ui/textarea';
import { useUserSettingsQuery } from '../../../application/use-user-settings';

interface OrgAiQuotaSummary {
  planTier: string;
  monthlyLimit: number;
  monthlyUsed: number;
  purchasedBalance: number;
  tokensRemaining: number;
  maxAiModelTier: string;
}

interface TopUpPack {
  id: string;
  label: string;
  tokens: number;
  priceUsdCents: number;
}

interface AiTeacherPreference {
  tone: string;
  voiceEnabled: boolean;
  customNotes: string | null;
}

export function AiTokensPanel() {
  const orgId = sessionStore((s) => s.currentUser?.activeOrganization?.id);
  const activePlan = sessionStore((s) => s.currentUser?.activePlan);
  const settingsQuery = useUserSettingsQuery();

  const [quota, setQuota] = useState<OrgAiQuotaSummary | null>(null);
  const [packs, setPacks] = useState<TopUpPack[]>([]);
  const [tone, setTone] = useState('balanced');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [customNotes, setCustomNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!orgId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void Promise.all([
      apiClient
        .get<OrgAiQuotaSummary>(`/orgs/${orgId}/billing/ai-quota`)
        .then((r) => r.data)
        .catch(() => null),
      apiClient
        .get<{ topUpPacks: TopUpPack[] }>(`/orgs/${orgId}/billing/plans`)
        .then((r) => r.data.topUpPacks ?? [])
        .catch(() => []),
      apiClient
        .get<AiTeacherPreference>(`/organizations/${orgId}/ai/preferences`)
        .then((r) => r.data)
        .catch(() => null),
    ])
      .then(([q, p, pr]) => {
        if (q) setQuota(q);
        setPacks(p);
        if (pr) {
          if (pr.tone) setTone(pr.tone);
          if (typeof pr.voiceEnabled === 'boolean') setVoiceEnabled(pr.voiceEnabled);
          setCustomNotes(pr.customNotes ?? '');
        }
      })
      .finally(() => setLoading(false));
  }, [orgId]);

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;
    setSavingPrefs(true);
    setSavedSuccess(false);
    setNotice(null);
    try {
      await apiClient.put(`/organizations/${orgId}/ai/preferences`, {
        tone,
        voiceEnabled,
        customNotes: customNotes.trim() || null,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch {
      setNotice('Could not save AI preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-xs text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span>Loading AI & token settings…</span>
      </div>
    );
  }

  const limit = quota?.monthlyLimit ?? 10_000;
  const used = quota?.monthlyUsed ?? 0;
  const remaining = quota?.tokensRemaining ?? limit;
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          AI & Tokens
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Monitor your organization’s AI token balance, add token packs, and configure assistant behavior.
        </p>
      </div>

      {notice && (
        <p className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs text-foreground">
          {notice}
        </p>
      )}

      {/* Token Balance & Plan */}
      <div className="space-y-4 pb-6 border-b border-border/40">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Cpu className="size-4 text-primary" />
            <span>Monthly Token Allowance</span>
          </h3>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5"
            onClick={() => useTeacherPlansDialog.getState().open()}
          >
            <Sparkles className="size-3.5 text-primary" />
            <span>Upgrade Plan</span>
          </Button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {activePlan?.name ?? quota?.planTier ?? 'Free'} plan ·{' '}
              <span className="capitalize">
                {activePlan?.maxAiModelTier ?? quota?.maxAiModelTier ?? 'low'}-tier models
              </span>
            </span>
            <span className="font-mono font-semibold text-foreground">
              {remaining.toLocaleString()} remaining
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${Math.max(4, 100 - pct)}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-muted-foreground">
            <span>{used.toLocaleString()} used</span>
            <span>{limit.toLocaleString()} / month</span>
          </div>
        </div>
      </div>

      {/* Token Top-Up Packs */}
      {packs.length > 0 && (
        <div className="space-y-4 pb-6 border-b border-border/40">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Zap className="size-4 text-primary" />
            <span>AI Token Top-Up Packs</span>
          </h3>

          <div className="divide-y divide-border/30">
            {packs.map((pack) => (
              <div
                key={pack.id}
                className="flex items-center justify-between gap-4 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-medium text-foreground">
                      {pack.label}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      ${(pack.priceUsdCents / 100).toFixed(2)}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Adds {pack.tokens.toLocaleString()} non-expiring AI tokens.
                  </p>
                </div>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  className="h-8 text-xs shrink-0"
                  onClick={() =>
                    setNotice(
                      `Checkout for ${pack.label} will open once payment gateway integration is enabled.`,
                    )
                  }
                >
                  Purchase
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Preferences (Persisted in Backend) */}
      <form onSubmit={(e) => void handleSavePrefs(e)} className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <span>Assistant Preferences</span>
        </h3>

        <div className="space-y-4 max-w-lg">
          <div className="space-y-1.5">
            <Label htmlFor="ai-tone" className="text-xs font-medium text-muted-foreground">
              Response Tone
            </Label>
            <Select value={tone} onValueChange={(v) => v && setTone(v)}>
              <SelectTrigger id="ai-tone" className="h-9 w-full text-xs">
                <SelectValue placeholder="Select response tone" />
              </SelectTrigger>
              <SelectContent>
                {(settingsQuery.data?.catalog?.aiTones ?? []).map((item) => (
                  <SelectItem key={item.value} value={item.value} className="text-xs">
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-start justify-between gap-4 py-2">
            <div className="space-y-0.5">
              <span className="text-xs sm:text-sm font-medium text-foreground">
                Voice Responses Enabled
              </span>
              <p className="text-xs text-muted-foreground">
                Allow Eduvia AI to synthesize spoken audio replies for voice turns.
              </p>
            </div>
            <Switch
              checked={voiceEnabled}
              onCheckedChange={setVoiceEnabled}
              aria-label="Toggle AI voice responses"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ai-notes" className="text-xs font-medium text-muted-foreground">
              Custom Teaching Instructions
            </Label>
            <Textarea
              id="ai-notes"
              rows={3}
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="Optional instructions for how Eduvia AI should format lesson plans or feedback..."
              className="text-xs"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div>
            {savedSuccess && (
              <span className="flex items-center gap-1.5 text-xs text-primary font-medium">
                <Check className="size-3.5" />
                AI preferences saved!
              </span>
            )}
          </div>
          <Button type="submit" size="sm" className="h-9 px-5 text-xs font-semibold" disabled={savingPrefs}>
            {savingPrefs && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
            Save Preferences
          </Button>
        </div>
      </form>
    </div>
  );
}
