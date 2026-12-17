export const CONSENT_KEY = 'ae-analytics-consent';
export type ConsentChoice = 'accepted' | 'declined';

export function readConsent(storage: Pick<Storage, 'getItem'>): ConsentChoice | null {
  const value = storage.getItem(CONSENT_KEY);
  return value === 'accepted' || value === 'declined' ? value : null;
}

export function shouldShowBanner(measurementId: string | undefined, choice: ConsentChoice | null): boolean {
  return Boolean(measurementId) && choice === null;
}

export function loadGoogleAnalytics(measurementId: string, documentRef: Document): void {
  if (documentRef.querySelector(`script[data-ga="${measurementId}"]`)) return;
  const win = documentRef.defaultView as (Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void }) | null;
  if (!win) return;
  win.dataLayer = win.dataLayer || [];
  win.gtag = function gtag(...args: unknown[]) {
    win.dataLayer?.push(args);
  };
  win.gtag('js', new Date());
  win.gtag('config', measurementId, { anonymize_ip: true });
  const script = documentRef.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  script.dataset.ga = measurementId;
  documentRef.head.append(script);
}
