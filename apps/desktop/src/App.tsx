import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { openUrl } from '@tauri-apps/plugin-opener';
import { onIdTokenChanged, signInWithCustomToken, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { getDesktopAuth } from './firebase';
import { QUESTBORNE_API_BASE } from './config';

type RuntimeInfo = {
  appVersion: string;
  operatingSystem: string;
  architecture: string;
};

type PresenceStatus = 'online' | 'studying' | 'gaming' | 'away' | 'invisible';
type DesktopSettings = { presenceStatus: PresenceStatus };
type Section = 'overview' | 'presence' | 'sound' | 'connections' | 'settings';
type Pairing = { pairingId: string; verifier: string; code: string; expiresInSeconds: number };

const statusOptions: { value: PresenceStatus; label: string; detail: string }[] = [
  { value: 'online', label: 'Online', detail: 'Available in your realm' },
  { value: 'studying', label: 'Studying', detail: 'Focused on a learning session' },
  { value: 'gaming', label: 'Gaming', detail: 'Playing a game' },
  { value: 'away', label: 'Away', detail: 'Stepped away for a moment' },
  { value: 'invisible', label: 'Invisible', detail: 'Keep activity private' },
];

const sections: { id: Section; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: '⌂' },
  { id: 'presence', label: 'Presence', icon: '◉' },
  { id: 'sound', label: 'Soundscape', icon: '♫' },
  { id: 'connections', label: 'Connections', icon: '⌘' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

export default function App() {
  const [section, setSection] = useState<Section>('overview');
  const [runtime, setRuntime] = useState<RuntimeInfo | null>(null);
  const [settings, setSettings] = useState<DesktopSettings>({ presenceStatus: 'invisible' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [credentialSaved, setCredentialSaved] = useState(false);
  const [account, setAccount] = useState<User | null>(null);
  const [pairing, setPairing] = useState<Pairing | null>(null);
  const [pairingBusy, setPairingBusy] = useState(false);
  const [pairingStatus, setPairingStatus] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      invoke<RuntimeInfo>('desktop_runtime'),
      invoke<DesktopSettings>('load_desktop_settings'),
    ]).then(([runtimeInfo, savedSettings]) => {
      if (!active) return;
      setRuntime(runtimeInfo);
      setSettings(savedSettings);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'The native desktop bridge could not be reached.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    let unsubscribeAuth: (() => void) | undefined;
    void (async () => {
      try {
        const auth = await getDesktopAuth();
        if (!active) return;
        unsubscribeAuth = onIdTokenChanged(auth, user => { if (active) setAccount(user); });
        const saved = await invoke<boolean>('has_desktop_refresh_token');
        if (active) setCredentialSaved(saved);
        if (saved && !auth.currentUser) {
          const customToken = await invoke<string>('restore_desktop_session');
          const credential = await signInWithCustomToken(auth, customToken);
          await invoke('store_desktop_refresh_token', { refreshToken: credential.user.refreshToken });
          if (active) setNotice('Your Questborne desktop session has been restored.');
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not restore the saved desktop session.');
      }
    })();
    return () => { active = false; unsubscribeAuth?.(); };
  }, []);


  async function startPairing() {
    setPairingBusy(true);
    setError('');
    setNotice('');
    setPairingStatus('');
    try {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      const verifier = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
      const response = await fetch('https://questborne-git-feature-mivax-a-8a8802-natpro123x-7221s-projects.vercel.app/api/desktop/pair', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', verifier, deviceName: 'Questborne Desktop', platform: 'windows' }),
      });
      const data = await response.json() as Pairing & { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not start desktop pairing.');
      setPairing({ pairingId: data.pairingId, verifier, code: data.code, expiresInSeconds: data.expiresInSeconds });
      setPairingStatus('Waiting for approval in your browser…');
      const approvalUrl = new URL('https://questborne-git-feature-mivax-a-8a8802-natpro123x-7221s-projects.vercel.app');
      approvalUrl.searchParams.set('desktop-pair', data.code);
      await openUrl(approvalUrl.toString());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not start account linking.');
      setPairing(null);
    } finally {
      setPairingBusy(false);
    }
  }

  async function forgetAccount() {
    try {
      const auth = await getDesktopAuth();
      const user = auth.currentUser;
      if (user) {
        const idToken = await user.getIdToken();
        const response = await fetch('https://questborne-git-feature-mivax-a-8a8802-natpro123x-7221s-projects.vercel.app/api/desktop/revoke', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + idToken },
        });
        const data = await response.json() as { error?: string };
        if (!response.ok) throw new Error(data.error || 'Could not revoke this desktop device.');
      }
      await firebaseSignOut(auth);
      await invoke('clear_desktop_refresh_token');
      setCredentialSaved(false);
      setAccount(null);
      setPairing(null);
      setNotice('This desktop device has been revoked and signed out.');
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not revoke and sign out this desktop.');
    }
  }

  useEffect(() => {
    if (!pairing) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = Date.now() + pairing.expiresInSeconds * 1000;
    const poll = async () => {
      if (cancelled) return;
      if (Date.now() >= deadline) {
        setPairingStatus('This code expired. Start a new pairing request.');
        setPairing(null);
        return;
      }
      try {
        const response = await fetch('https://questborne-git-feature-mivax-a-8a8802-natpro123x-7221s-projects.vercel.app/api/desktop/pair', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'poll', pairingId: pairing.pairingId, verifier: pairing.verifier }),
        });
        const data = await response.json() as { status?: string; customToken?: string; deviceId?: string; error?: string };
        if (cancelled) return;
        if (response.ok && data.status === 'approved' && data.customToken) {
          const auth = await getDesktopAuth();
          const credential = await signInWithCustomToken(auth, data.customToken);
          await invoke('store_desktop_refresh_token', { refreshToken: credential.user.refreshToken });
          if (cancelled) return;
          setCredentialSaved(true);
          setPairing(null);
          setPairingStatus('Device linked successfully.');
          setNotice('Questborne account linked to this Windows desktop.');
          setAccount(credential.user);
          return;
        }
        if (!response.ok) throw new Error(data.error || 'Pairing request failed.');
        setPairingStatus('Waiting for you to approve the matching code in your browser…');
      } catch (reason) {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : 'Could not complete desktop pairing.');
          setPairing(null);
        }
        return;
      }
      timer = setTimeout(poll, 2000);
    };
    timer = setTimeout(poll, 1500);
    return () => { cancelled = true; if (timer) clearTimeout(timer); };
  }, [pairing]);

  async function savePresence() {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await invoke('save_desktop_settings', { settings });
      setNotice('Preference saved securely on this PC.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save this preference.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">Q</div>
          <div><strong>QUESTBORNE</strong><span>DESKTOP COMPANION</span></div>
        </div>
        <div className="nav-label">YOUR REALM</div>
        <nav aria-label="Main navigation">
          {sections.map((item) => (
            <button key={item.id} className={section === item.id ? 'nav-item active' : 'nav-item'} onClick={() => setSection(item.id)}>
              <span className="nav-icon">{item.icon}</span>{item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="connection-dot" />
          <div><strong>Desktop shell</strong><span>{runtime ? 'Native bridge connected' : 'Checking native bridge…'}</span></div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div><span className="eyebrow">COOLSTONE INNOVATES PROJECTS</span><h1>{sections.find((item) => item.id === section)?.label}</h1></div>
          <div className="topbar-status"><span className="status-dot" /> LOCAL DESKTOP</div>
        </header>

        {error && <div className="notice error" role="alert">{error}</div>}
        {notice && <div className="notice success" role="status">{notice}</div>}

        {section === 'overview' && (
          <section className="content-grid">
            <article className="hero-card">
              <div className="hero-orb">✦</div>
              <span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span>
              <h2>Welcome to your<br /><em>learning realm.</em></h2>
              <p>Questborne Desktop is being built as your native companion for focused learning, ambient sound and gaming presence.</p>
              <button className="primary-button" onClick={() => setSection('presence')}>Configure Presence <span>↗</span></button>
            </article>
            <article className="panel-card status-card">
              <span className="eyebrow">THIS DEVICE</span>
              <h3>Native runtime</h3>
              {loading ? <p className="muted">Checking desktop runtime…</p> : runtime ? (
                <dl className="runtime-list">
                  <div><dt>Application</dt><dd>Questborne {runtime.appVersion}</dd></div>
                  <div><dt>Operating system</dt><dd>{runtime.operatingSystem}</dd></div>
                  <div><dt>Architecture</dt><dd>{runtime.architecture}</dd></div>
                </dl>
              ) : <p className="muted">Open this screen inside the installed desktop shell to inspect runtime details.</p>}
            </article>
            <article className="panel-card wide-card">
              <div><span className="eyebrow">BUILD STATUS</span><h3>The foundations are in place.</h3><p>Native window, runtime bridge and device-local settings are the first working layer. Account sync, game detection and Spotify are not active yet.</p></div>
              <span className="milestone-tag">MILESTONE 01</span>
            </article>
          </section>
        )}

        {section === 'presence' && (
          <section className="single-column">
            <article className="panel-card">
              <span className="eyebrow">PRESENCE PREFERENCES</span>
              <h2>Choose your status.</h2>
              <p className="muted">This setting is currently stored on this PC only. It does not publish to your Questborne account or friends yet.</p>
              <div className="status-options">
                {statusOptions.map((option) => (
                  <button key={option.value} className={settings.presenceStatus === option.value ? 'status-option selected' : 'status-option'} onClick={() => { setSettings({ presenceStatus: option.value }); setNotice(''); }}>
                    <span className={'presence-indicator ' + option.value} />
                    <span><strong>{option.label}</strong><small>{option.detail}</small></span>
                    <span className="radio-mark">{settings.presenceStatus === option.value ? '●' : '○'}</span>
                  </button>
                ))}
              </div>
              <button className="primary-button save-button" onClick={savePresence} disabled={saving}>{saving ? 'Saving…' : 'Save on this PC'}</button>
            </article>
            <article className="panel-card roadmap-card">
              <span className="eyebrow">AUTOMATIC ACTIVITY</span>
              <h3>Game detection is not enabled.</h3>
              <p className="muted">Windows detection will be opt-in and allowlist-based. You will be able to pause detection or exclude individual games before it is activated.</p>
            </article>
          </section>
        )}

        {section === 'sound' && <ComingSoon title="A soundscape for deep focus." body="Original ambient loops and sound controls will live here. This desktop client does not stream Spotify or play background audio yet." />}
        {section === 'connections' && (
          <section className="single-column">
            <article className="panel-card">
              <span className="eyebrow">ACCOUNT & DEVICE SECURITY</span>
              <h2>Connect your Questborne account.</h2>
              <p className="muted">Link this app to the same Questborne account you use on the web. Approval happens in your browser; your Questborne password is never entered into this desktop app.</p>
              <div className="runtime-list">
                <div><dt>Account</dt><dd>{account ? account.email || account.displayName || 'Signed in' : 'Not linked'}</dd></div>
                <div><dt>Windows Credential Manager</dt><dd>{credentialSaved ? 'Protected desktop credential saved' : 'No desktop credential saved'}</dd></div>
                <div><dt>Device security</dt><dd>One-time approval code · 5-minute expiry</dd></div>
              </div>
              {pairing && <div className="pairing-code-panel"><span className="eyebrow">ENTER THIS CODE IN THE BROWSER</span><strong>{pairing.code}</strong><p>{pairingStatus}</p></div>}
              {pairingStatus && !pairing && <p className="muted" role="status">{pairingStatus}</p>}
              <div className="flex-actions">
                {!account ? <button className="primary-button" disabled={pairingBusy || !!pairing} onClick={() => void startPairing()}>{pairingBusy ? 'Starting…' : pairing ? 'Waiting for approval…' : 'Link Questborne account'}</button> : <button className="primary-button" onClick={() => void forgetAccount()}>Sign out this desktop</button>}
                {pairing && <button className="secondary-button" onClick={() => { setPairing(null); setPairingStatus('Pairing cancelled.'); }}>Cancel pairing</button>}
              </div>
              <p className="muted">After approval, your Firebase desktop session is saved in Windows Credential Manager. Device revocation and cloud sync are the next integration layer.</p>
            </article>
            <article className="panel-card">
              <span className="eyebrow">COMING NEXT</span>
              <h3>Secure account pairing</h3>
              <p className="muted">The native credential vault is now wired into the desktop runtime. The next integration step is the one-time web approval and token exchange, followed by device revocation and cloud sync.</p>
            </article>
          </section>
        )}
        {section === 'settings' && <ComingSoon title="Your desktop, your rules." body="Native startup behavior, notifications, device pairing and privacy controls will be added here after their permission flows are implemented." />}
      </main>
    </div>
  );
}

function ComingSoon({ title, body }: { title: string; body: string }) {
  return <section className="single-column"><article className="panel-card coming-soon"><span className="eyebrow">IN DEVELOPMENT</span><h2>{title}</h2><p className="muted">{body}</p><span className="milestone-tag">NOT CONNECTED YET</span></article></section>;
}
