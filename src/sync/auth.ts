// Web: Firebase keeps the anonymous sign-in in the browser's own storage.
import type { FirebaseApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';

export function makeAuth(app: FirebaseApp): Auth {
  return getAuth(app);
}
