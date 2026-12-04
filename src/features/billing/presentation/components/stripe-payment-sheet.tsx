import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { AlertCircle, ArrowLeft, Loader2, Lock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/shared/ui/button';

let cachedStripePromise: Promise<Stripe | null> | null = null;

function getStripePromise(): Promise<Stripe | null> | null {
  const key = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY?.trim();
  if (!key) return null;
  if (!cachedStripePromise) {
    cachedStripePromise = loadStripe(key);
  }
  return cachedStripePromise;
}

interface StripePaymentSheetFormProps {
  submitLabel: string;
  onSuccess: () => void;
  onBack?: () => void;
}

function StripePaymentSheetForm({
  submitLabel,
  onSuccess,
  onBack,
}: StripePaymentSheetFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setErrorMessage(null);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: window.location.href,
      },
      redirect: 'if_required',
    });

    setSubmitting(false);

    if (error) {
      setErrorMessage(
        error.message ?? 'Payment could not be completed. Please check your card details.',
      );
      return;
    }

    onSuccess();
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <div className="rounded-xl border border-border/70 bg-background p-4">
        <PaymentElement options={{ layout: 'tabs' }} />
      </div>

      {errorMessage ? (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-3 pt-1">
        {onBack ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            disabled={submitting}
            className="gap-1.5"
          >
            <ArrowLeft className="size-3.5" />
            Back
          </Button>
        ) : (
          <span />
        )}

        <Button
          type="submit"
          disabled={!stripe || !elements || submitting}
          className="gap-2 rounded-full px-6"
        >
          {submitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Lock className="size-3.5" />
          )}
          <span>{submitting ? 'Processing…' : submitLabel}</span>
        </Button>
      </div>

      <p className="text-center text-[11px] text-muted-foreground">
        Payments are encrypted and processed securely by Stripe.
      </p>
    </form>
  );
}

export interface StripePaymentSheetProps {
  clientSecret: string;
  submitLabel: string;
  summaryTitle?: string;
  summarySubtitle?: string;
  amountLabel?: string;
  onSuccess: () => void;
  onBack?: () => void;
}

export function StripePaymentSheet({
  clientSecret,
  submitLabel,
  summaryTitle,
  summarySubtitle,
  amountLabel,
  onSuccess,
  onBack,
}: StripePaymentSheetProps) {
  const stripePromise = useMemo(() => getStripePromise(), []);
  const isDark =
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark');

  if (!stripePromise) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-700 dark:text-amber-300">
        Stripe publishable key (<code>VITE_STRIPE_PUBLISHABLE_KEY</code>) is not configured in this environment.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {summaryTitle || amountLabel ? (
        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/30 px-4 py-3">
          <div>
            {summaryTitle ? (
              <p className="text-sm font-semibold text-foreground">
                {summaryTitle}
              </p>
            ) : null}
            {summarySubtitle ? (
              <p className="text-xs text-muted-foreground">{summarySubtitle}</p>
            ) : null}
          </div>
          {amountLabel ? (
            <span className="font-heading text-lg font-bold text-foreground">
              {amountLabel}
            </span>
          ) : null}
        </div>
      ) : null}

      <Elements
        stripe={stripePromise}
        options={{
          clientSecret,
          appearance: {
            theme: isDark ? 'night' : 'stripe',
            variables: {
              borderRadius: '10px',
            },
          },
        }}
      >
        <StripePaymentSheetForm
          submitLabel={submitLabel}
          onSuccess={onSuccess}
          onBack={onBack}
        />
      </Elements>
    </div>
  );
}
