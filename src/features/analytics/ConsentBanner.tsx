import { useEffect, useState } from 'react';
import { loadGoogleAnalytics, readConsent, shouldShowBanner, CONSENT_KEY, type ConsentChoice } from './consent';

const measurementId = import.meta.env.PUBLIC_GA_MEASUREMENT_ID as string | undefined;

export function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const choice = readConsent(localStorage);
    if (choice === 'accepted' && measurementId) loadGoogleAnalytics(measurementId, document);
    setVisible(shouldShowBanner(measurementId, choice));
  }, []);

  if (!visible || !measurementId) return null;

  const choose = (choice: ConsentChoice) => {
    localStorage.setItem(CONSENT_KEY, choice);
    if (choice === 'accepted') loadGoogleAnalytics(measurementId, document);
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
