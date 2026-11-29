export type Profile = { email: string; name: string; picture?: string };

async function post(path: string, body: unknown): Promise<Profile> {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? 'Sign-in failed.');
  return d as Profile;
}

/** The server checks the token's signature, issuer and audience before trusting it. */
export const verifyGoogle = (credential: string) => post('/api/auth/google', { credential });
export const verifyApple = (idToken: string, name?: string) => post('/api/auth/apple', { idToken, name });

export function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Couldn’t load the sign-in script.'));
    document.head.append(s);
  });
}

export const loadGoogle = () => loadScript('https://accounts.google.com/gsi/client');

export async function appleSignIn(): Promise<{ idToken: string; name?: string }> {
  await loadScript('https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js');
  window.AppleID.auth.init({
    clientId: import.meta.env.VITE_APPLE_CLIENT_ID,
    scope: 'name email',
    redirectURI: import.meta.env.VITE_APPLE_REDIRECT_URI,
    usePopup: true,
  });
  const r = await window.AppleID.auth.signIn();
  const n = r.user?.name;
  return { idToken: r.authorization.id_token, name: n ? `${n.firstName ?? ''} ${n.lastName ?? ''}`.trim() : undefined };
}
