import { GoogleAuthProvider, OAuthProvider, signInWithPopup, signOut as firebaseSignOut, onIdTokenChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, type User } from 'firebase/auth';
import { auth, authPersistenceReady } from './firebase';

export type Profile = { uid: string; email: string; name: string; picture?: string };

export function profileFromUser(user: User): Profile {
  return { uid: user.uid, email: user.email ?? '', name: user.displayName || user.email?.split('@')[0] || 'Player', picture: user.photoURL ?? undefined };
}

async function syncServerSession(user: User) {
  const idToken = await user.getIdToken();
  const response = await fetch('/api/session', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  if (!response.ok) throw new Error('Could not establish the secure server session.');
}

export async function signUpWithEmail(email: string, password: string, name: string): Promise<Profile> {
  await authPersistenceReady;
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(credential.user, { displayName: name.trim() });
  return profileFromUser(credential.user);
}

export async function signInWithEmail(email: string, password: string): Promise<Profile> {
  await authPersistenceReady;
  return profileFromUser((await signInWithEmailAndPassword(auth, email.trim(), password)).user);
}

export async function signInWithGoogle(): Promise<Profile> {
  await authPersistenceReady;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return profileFromUser((await signInWithPopup(auth, provider)).user);
}

/**
 * Discord is configured as a Firebase OpenID Connect provider with provider ID
 * oidc.discord. Client credentials stay in Firebase Authentication settings and
 * are never shipped to the browser.
 */
export async function signInWithDiscord(): Promise<Profile> {
  await authPersistenceReady;
  const provider = new OAuthProvider('oidc.discord');
  provider.addScope('openid');
  provider.addScope('identify');
  provider.addScope('email');
  provider.setCustomParameters({ prompt: 'consent' });
  return profileFromUser((await signInWithPopup(auth, provider)).user);
}

export async function signInWithApple(): Promise<Profile> {
  await authPersistenceReady;
  const provider = new OAuthProvider('apple.com');
  provider.addScope('email');
  provider.addScope('name');
  return profileFromUser((await signInWithPopup(auth, provider)).user);
}

export async function signOut() {
  try {
    await fetch('/api/session', { method: 'DELETE', credentials: 'same-origin' });
  } catch {
    // Firebase sign-out must still complete if the network is unavailable.
  }
  await firebaseSignOut(auth);
}

export const subscribeAuth = (callback: (profile: Profile | null) => void) =>
  onIdTokenChanged(auth, user => {
    if (!user) {
      // Never hold the app's first render hostage to a best-effort cookie request.
      callback(null);
      void fetch('/api/session', { method: 'DELETE', credentials: 'same-origin' }).catch(() => {
        /* best-effort cookie cleanup */
      });
      return;
    }

    // Firebase has already restored the client identity. Render the academy immediately;
    // establish the optional server cookie in the background so a suspended mobile tab
    // or a slow API cannot leave the app stuck on its startup screen.
    callback(profileFromUser(user));
    void (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      try {
        await authPersistenceReady;
        const idToken = await user.getIdToken();
        const response = await fetch('/api/session', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Could not establish the secure server session.');
      } catch (error) {
        console.warn('Questborne secure server session unavailable:', error);
      } finally {
        window.clearTimeout(timeout);
      }
    })();
  });
