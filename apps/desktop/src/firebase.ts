import { getApp, getApps, initializeApp } from 'firebase/app';
import { browserLocalPersistence, getAuth, setPersistence } from 'firebase/auth';

// Public Firebase client configuration shared with Questborne Web.
// Privileged Firebase credentials remain server-side.
const firebaseConfig = {
  apiKey: 'AIzaSyDVxTD7SDHMfKu-7v-_jVZ5buwZ3616ins',
  authDomain: 'questborne-fff9a.firebaseapp.com',
  projectId: 'questborne-fff9a',
  storageBucket: 'questborne-fff9a.firebasestorage.app',
  messagingSenderId: '774821452977',
  appId: '1:774821452977:web:407251a6a3d527d250d690',
  measurementId: 'G-K67NJXP887',
};

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const desktopAuth = getAuth(firebaseApp);
export const desktopAuthReady = setPersistence(desktopAuth, browserLocalPersistence);
