export const IS_DEMO_MODE =
  process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const DEMO_MAX_CUSTOM_TRIPS = 1;

export function getCheckoutUrl(): string {
  return process.env.NEXT_PUBLIC_CHECKOUT_URL || "/demo#pricing";
}
