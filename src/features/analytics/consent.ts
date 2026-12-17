export const CONSENT_KEY = 'ae-analytics-consent';
export const DEFAULT_GA_MEASUREMENT_ID = 'G-0LM8T1MN0J';

export function resolveMeasurementId(configured: string | undefined): string {
  return configured || DEFAULT_GA_MEASUREMENT_ID;
}
export type ConsentChoice = 'accepted' | 'declined';

export function readConsent(storage: Pick<Storage, 'getItem'>): ConsentChoice | null {
  const value = storage.getItem(CONSENT_KEY);
  return value === 'accepted' || value === 'declined' ? value : null;
}

export function shouldShowBanner(
  measurementId: string | undefined,
  choice: ConsentChoice | null,
  dev = false,
): boolean {
  return (Boolean(measurementId) || dev) && choice === null;
}

export function loadGoogleAnalytics(measurementId: string, documentRef: Document, debug = false): void {
  if (!measurementId) return;
  if (documentRef.querySelector(`script[data-ga="${measurementId}"]`)) return;
  const win = documentRef.defaultView as
    | (Window & { dataLayer?: unknown[]; gtag?: (command: string, ...args: unknown[]) => void })
    | null;
  if (!win) return;
  win.dataLayer = win.dataLayer || [];
  // GA4 only reads Arguments objects. A rest-param array is ignored.
  win.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    win.dataLayer?.push(arguments);
  };
  win.gtag('js', new Date());
  win.gtag('config', measurementId, {
    anonymize_ip: true,
    ...(debug ? { debug_mode: true } : {}),
  });
  const script = documentRef.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  script.dataset.ga = measurementId;
  documentRef.head.append(script);
}
