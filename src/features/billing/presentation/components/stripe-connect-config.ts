export const STRIPE_PUBLISHABLE_KEY =
  (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined)?.trim() ??
  '';

export function isStripePublishableKeyConfigured(): boolean {
  return STRIPE_PUBLISHABLE_KEY.length > 0;
}
