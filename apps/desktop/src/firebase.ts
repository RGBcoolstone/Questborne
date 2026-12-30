import { getApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import { browserLocalPersistence, getAuth, setPersistence, type Auth } from 'firebase/auth';

let authPromise: Promise<Auth> | undefined;

async function initialiseDesktopAuth(): Promise<Auth> {
  const response = await fetch('https://questborne-academy.vercel.app/api/desktop/config');
  const config = await response.json() as FirebaseOptions & { error?: string };
  if (!response.ok || !config.apiKey || !config.authDomain || !config.projectId || !config.appId) {
    throw new Error(config.error || 'Questborne desktop authentication is not configured.');
  }
  const app = getApps().some(item => item.name === 'questborne-desktop')
    ? getApp('questborne-desktop')
    : initializeApp(config, 'questborne-desktop');
  const auth = getAuth(app);
  await setPersistence(auth, browserLocalPersistence);
  return auth;
}

// Public Firebase configuration is retrieved over HTTPS at runtime rather than
// embedded in the installer. Admin credentials are never exposed by this route.
export function getDesktopAuth(): Promise<Auth> {
  authPromise ??= initialiseDesktopAuth().catch(error => {
    authPromise = undefined;
    throw error;
  });
  return authPromise;
}
