import { GoogleAuthProvider, OAuthProvider, signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, type User } from 'firebase/auth';
import { auth, authPersistenceReady } from './firebase';
export type Profile = { uid: string; email: string; name: string; picture?: string };
export function profileFromUser(user: User): Profile {
 return { uid:user.uid, email:user.email ?? '', name:user.displayName || user.email?.split('@')[0] || 'Player', picture:user.photoURL ?? undefined };
}
export async function signUpWithEmail(email:string,password:string,name:string):Promise<Profile>{
 await authPersistenceReady;
 const credential=await createUserWithEmailAndPassword(auth,email.trim(),password);
 await updateProfile(credential.user,{displayName:name.trim()});
 return profileFromUser(credential.user);
}
export async function signInWithEmail(email:string,password:string):Promise<Profile>{
 await authPersistenceReady;
 return profileFromUser((await signInWithEmailAndPassword(auth,email.trim(),password)).user);
}
export async function signInWithGoogle(): Promise<Profile> {
 await authPersistenceReady;
 const provider = new GoogleAuthProvider();
 provider.setCustomParameters({ prompt:'select_account' });
 return profileFromUser((await signInWithPopup(auth,provider)).user);
}
export async function signInWithApple(): Promise<Profile> {
 await authPersistenceReady;
 const provider = new OAuthProvider('apple.com');
 provider.addScope('email'); provider.addScope('name');
 return profileFromUser((await signInWithPopup(auth,provider)).user);
}
export const signOut = () => firebaseSignOut(auth);
export const subscribeAuth = (callback:(profile:Profile|null)=>void) => onAuthStateChanged(auth,user=>callback(user?profileFromUser(user):null));
