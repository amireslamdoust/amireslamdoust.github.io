import { useEffect, useState } from 'react';
import {
  loadGoogleAnalytics,
  readConsent,
  resolveMeasurementId,
  shouldShowBanner,
  CONSENT_KEY,
  type ConsentChoice,
} from './consent';

const measurementId = resolveMeasurementId(import.meta.env.PUBLIC_GA_MEASUREMENT_ID as string | undefined);
const devPreview = import.meta.env.DEV;

export function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const choice = readConsent(localStorage);
    if (choice === 'accepted') loadGoogleAnalytics(measurementId, document, devPreview);
    setVisible(shouldShowBanner(measurementId, choice, devPreview));
  }, []);

  if (!visible) return null;

  const choose = (choice: ConsentChoice) => {
    localStorage.setItem(CONSENT_KEY, choice);
    if (choice === 'accepted') loadGoogleAnalytics(measurementId, document, devPreview);
    setVisible(false);
  };

  return (
    <div className="consent" role="dialog" aria-labelledby="consent-title">
      <p id="consent-title">Optional analytics cookies help me see which sections are useful.</p>
      <div className="consent__actions">
        <button type="button" className="btn btn--ghost" onClick={() => choose('declined')}>
          Decline
        </button>
        <button type="button" className="btn btn--primary" onClick={() => choose('accepted')}>
          Accept
        </button>
      </div>
    </div>
  );
}
