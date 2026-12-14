export const IS_DEMO_MODE =
  process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const DEMO_MAX_CUSTOM_TRIPS = 1;
export const DEMO_MAX_CHANGES = 15;
const DEMO_CHANGES_KEY = "trip_planner_demo_changes_v1";

export function getCheckoutUrl(): string {
  return process.env.NEXT_PUBLIC_CHECKOUT_URL || "https://www.etsy.com";
}

export function getDemoChangesUsed(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(DEMO_CHANGES_KEY);
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function getDemoChangesRemaining(): number {
  return Math.max(0, DEMO_MAX_CHANGES - getDemoChangesUsed());
}

export function isDemoLimitReached(): boolean {
  return IS_DEMO_MODE && getDemoChangesRemaining() <= 0;
}

export function consumeDemoChange(): boolean {
  if (!IS_DEMO_MODE || typeof window === "undefined") return true;
  const used = getDemoChangesUsed();
  if (used >= DEMO_MAX_CHANGES) {
    window.dispatchEvent(new CustomEvent("tp-demo-limit-modal"));
    return false;
  }
  try {
    window.localStorage.setItem(DEMO_CHANGES_KEY, String(used + 1));
    window.dispatchEvent(new CustomEvent("tp-demo-change"));
  } catch {
    // ignore
  }
  return true;
}
