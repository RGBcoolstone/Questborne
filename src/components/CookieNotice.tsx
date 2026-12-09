import { useState } from 'react';

function readConsent() {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.split(';').map(part => part.trim()).find(part => part.startsWith('qb_cookie_consent='));
  return match ? decodeURIComponent(match.slice('qb_cookie_consent='.length)) : '';
}

export default function CookieNotice() {
  const [choice, setChoice] = useState(readConsent);
  if (choice) return null;

  const choose = (value: 'essential' | 'optional') => {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `qb_cookie_consent=${value}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    setChoice(value);
  };

  return (
    <aside className="qb-cookie-notice" role="region" aria-label="Cookie preferences">
      <div className="qb-cookie-copy">
        <p className="font-bold text-white">A little note about cookies</p>
        <p className="mt-1 text-sm text-mute">Questborne uses essential session cookies to keep secure features working. Optional analytics cookies are not currently enabled. You can choose essential only or allow optional cookies for future preferences.</p>
        <a className="mt-2 inline-block text-xs font-semibold text-gold underline" href="/privacy">Read our privacy information</a>
      </div>
      <div className="qb-cookie-actions">
        <button type="button" className="btn-alt" onClick={() => choose('essential')}>Essential only</button>
        <button type="button" className="btn" onClick={() => choose('optional')}>Allow optional</button>
      </div>
    </aside>
  );
}
