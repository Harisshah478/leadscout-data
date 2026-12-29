/** Google Analytics 4. Off unless NEXT_PUBLIC_GA_ID is set and the visitor agrees. */
type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

const id = process.env.NEXT_PUBLIC_GA_ID?.trim() ?? "";
export const GA_ID = /^G-[A-Z0-9]+$/.test(id) ? id : "";

/** The workspace and admin console show customer and contact data, so they are never tracked. */
export function isTracked(pathname: string): boolean {
  return !/^\/(app|admin|auth|update-password)(\/|$)/.test(pathname);
}

export function setTracking(on: boolean): void {
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = !on;
}

export function loadAnalytics(): void {
  if (!GA_ID || window.gtag) return;
  const layer = (window.dataLayer ??= []);
  // gtag.js only accepts the arguments object, not an array.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    layer.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
}

export function trackSignUp(): void {
  window.gtag?.("event", "sign_up", { method: "email" });
}
