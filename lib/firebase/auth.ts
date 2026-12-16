import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously as firebaseSignInAnonymously,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  deleteUser,
  linkWithCredential,
  EmailAuthProvider,
  User,
} from 'firebase/auth';
import { auth } from './config';

export async function signUp(email: string, password: string): Promise<User> {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  return user;
}

export async function signIn(email: string, password: string): Promise<User> {
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  return user;
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth);
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

export async function deleteAccount(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('No authenticated user');
  await deleteUser(user);
}

export function onAuthChange(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInAnonymously(): Promise<User> {
  const { user } = await firebaseSignInAnonymously(auth);
  return user;
}

/**
 * Turn the current guest into an email account. Same uid → chart, journal, check-ins
 * and streak stay attached.
 */
export async function upgradeGuest(email: string, password: string): Promise<User> {
  const user = auth.currentUser;
  if (!user || !user.isAnonymous) throw new Error('Not a guest session');
  const { user: linked } = await linkWithCredential(user, EmailAuthProvider.credential(email, password));
  return linked;
}

export function getCurrentUser(): User | null {
  return auth.currentUser;
}

export function isGuestUser(): boolean {
  return auth.currentUser?.isAnonymous ?? false;
}
