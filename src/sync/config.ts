// The couple's private online space for sharing Together between two phones.
//
// Fill this in with the web-app settings from the Firebase console
// (Project settings → General → Your apps → Web app → "firebaseConfig").
// These values only say which Firebase project to talk to; they are not
// passwords. Who may read what is decided by firestore.rules in the repo root,
// which must be published in the console (Firestore → Rules).
//
// While this is null the app works exactly as before: everything stays on the
// phone, and the Share page says that sharing is not switched on yet.

import type { FirebaseOptions } from 'firebase/app';

export const FIREBASE_CONFIG: FirebaseOptions | null = {
  apiKey: 'AIzaSyBKOZbWgnZIQpMIEZvzL1CI0u78G204Mng',
  authDomain: 'walking-together-950f3.firebaseapp.com',
  projectId: 'walking-together-950f3',
  storageBucket: 'walking-together-950f3.firebasestorage.app',
  messagingSenderId: '978485357712',
  appId: '1:978485357712:web:e9246363046f8b114e7c15',
};
