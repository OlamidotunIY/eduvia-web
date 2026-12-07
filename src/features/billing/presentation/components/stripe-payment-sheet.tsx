import {
  CardCvcElement,
  CardExpiryElement,
  CardNumberElement,
  Elements,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';
import {
  loadStripe,
  type Stripe,
  type StripeElementStyle,
} from '@stripe/stripe-js';
import {
  AlertCircle,
  ArrowLeft,
  CreditCard,
  Loader2,
  Lock,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';

let cachedStripePromise: Promise<Stripe | null> | null = null;

function getStripePromise(): Promise<Stripe | null> | null {
  const key = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY?.trim();
  if (!key) return null;
  if (!cachedStripePromise) {
    cachedStripePromise = loadStripe(key);
  }
  return cachedStripePromise;
}

interface CustomCardFormProps {
  clientSecret: string;
  submitLabel: string;
  showBillingAddress?: boolean;
  onSuccess: () => void | Promise<void>;
  onBack?: () => void;
}

function CustomStripeCardForm({
  clientSecret,
  submitLabel,
  showBillingAddress = false,
  onSuccess,
  onBack,
}: CustomCardFormProps) {
  const stripe = useStripe();
  const elements = useElements();

  const [cardholderName, setCardholderName] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('US');
  const [focusedField, setFocusedField] = useState<
    'number' | 'expiry' | 'cvc' | null
  >(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isDark =
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark');

  const elementStyle = useMemo<StripeElementStyle>(
    () => ({
      base: {
        fontSize: '14px',
        fontFamily:
          'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
        color: isDark ? '#f4f4f5' : '#09090b',
        '::placeholder': {
          color: isDark ? '#71717a' : '#a1a1aa',
        },
      },
      invalid: {
        color: '#ef4444',
      },
    }),
    [isDark],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    const cardNumberEl = elements.getElement(CardNumberElement);
    if (!cardNumberEl) {
      setErrorMessage('Card input is not ready yet. Please try again.');
      return;
    }

    if (!cardholderName.trim()) {
      setErrorMessage('Please enter the cardholder name.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    const { error, paymentIntent } = await stripe.confirmCardPayment(
      clientSecret,
      {
        payment_method: {
          card: cardNumberEl,
          billing_details: {
            name: cardholderName.trim(),
            ...(showBillingAddress
              ? {
                  address: {
                    line1: addressLine1.trim() || undefined,
                    city: city.trim() || undefined,
                    postal_code: postalCode.trim() || undefined,
                    country: country.trim().toUpperCase() || undefined,
                  },
                }
              : {}),
          },
        },
      },
    );

    if (error) {
      setSubmitting(false);
      setErrorMessage(
        error.message ??
          'Payment could not be completed. Please check your card details.',
      );
      return;
    }

    if (
      paymentIntent &&
      paymentIntent.status !== 'succeeded' &&
      paymentIntent.status !== 'processing'
    ) {
      setSubmitting(false);
      setErrorMessage(`Unexpected payment status: ${paymentIntent.status}`);
      return;
    }

    try {
      await onSuccess();
    } finally {
      setSubmitting(false);
    }
  };

  const stripeBoxClass = (field: 'number' | 'expiry' | 'cvc') =>
    cn(
      'flex h-10 w-full items-center rounded-lg border bg-background px-3 transition-colors',
      focusedField === field
        ? 'border-ring ring-2 ring-ring/20'
        : 'border-input',
    );

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
      {/* Card Details Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <CreditCard className="size-4 text-primary" />
          <span>Card Information</span>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="checkout-cardholder" className="text-xs font-medium">
            Cardholder Name
          </Label>
          <Input
            id="checkout-cardholder"
            value={cardholderName}
            onChange={(e) => setCardholderName(e.target.value)}
            placeholder="Full name on card"
            autoComplete="cc-name"
            className="h-10 text-sm"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Card Number</Label>
          <div className={stripeBoxClass('number')}>
            <div className="w-full">
              <CardNumberElement
                options={{
                  style: elementStyle,
                  showIcon: true,
                  placeholder: '1234 1234 1234 1234',
                }}
                onFocus={() => setFocusedField('number')}
                onBlur={() => setFocusedField(null)}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Expiry Date</Label>
            <div className={stripeBoxClass('expiry')}>
              <div className="w-full">
                <CardExpiryElement
                  options={{ style: elementStyle, placeholder: 'MM / YY' }}
                  onFocus={() => setFocusedField('expiry')}
                  onBlur={() => setFocusedField(null)}
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">CVC</Label>
            <div className={stripeBoxClass('cvc')}>
              <div className="w-full">
                <CardCvcElement
                  options={{ style: elementStyle, placeholder: '123' }}
                  onFocus={() => setFocusedField('cvc')}
                  onBlur={() => setFocusedField(null)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Billing Address Section (for full checkout) */}
      {showBillingAddress ? (
        <div className="space-y-4 border-t border-border/60 pt-5">
          <p className="text-sm font-semibold text-foreground">
            Billing Address
          </p>

          <div className="space-y-1.5">
            <Label htmlFor="checkout-address" className="text-xs font-medium">
              Street Address
            </Label>
            <Input
              id="checkout-address"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              placeholder="123 Main Street"
              autoComplete="street-address"
              className="h-10 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="checkout-city" className="text-xs font-medium">
                City
              </Label>
              <Input
                id="checkout-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                autoComplete="address-level2"
                className="h-10 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="checkout-postal" className="text-xs font-medium">
                Postal / ZIP
              </Label>
              <Input
                id="checkout-postal"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="Postal code"
                autoComplete="postal-code"
                className="h-10 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="checkout-country" className="text-xs font-medium">
                Country Code
              </Label>
              <Input
                id="checkout-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="US, CA, GB"
                maxLength={2}
                className="h-10 text-sm uppercase"
              />
            </div>
          </div>
        </div>
      ) : null}

      {errorMessage ? (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-3 pt-2">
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
          className="h-11 gap-2 rounded-full px-7 text-sm font-semibold"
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
        Card details are encrypted end-to-end and never touch Eduvia servers.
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
  showBillingAddress?: boolean;
  onSuccess: () => void | Promise<void>;
  onBack?: () => void;
}

export function StripePaymentSheet({
  clientSecret,
  submitLabel,
  summaryTitle,
  summarySubtitle,
  amountLabel,
  showBillingAddress = false,
  onSuccess,
  onBack,
}: StripePaymentSheetProps) {
  const stripePromise = useMemo(() => getStripePromise(), []);

  if (!stripePromise) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-700 dark:text-amber-300">
        Stripe publishable key (<code>VITE_STRIPE_PUBLISHABLE_KEY</code>) is not
        configured in this environment.
      </div>
    );
  }

  return (
    <div className="space-y-5">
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

      <Elements stripe={stripePromise}>
        <CustomStripeCardForm
          clientSecret={clientSecret}
          submitLabel={submitLabel}
          showBillingAddress={showBillingAddress}
          onSuccess={onSuccess}
          onBack={onBack}
        />
      </Elements>
    </div>
  );
}
