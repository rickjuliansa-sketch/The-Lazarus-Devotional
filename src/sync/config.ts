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
  apiKey: 'AIzaSyCUy5deDhmbmp-EAMKkz45l682g8nz7gmM',
  authDomain: 'modern-machiavelli.firebaseapp.com',
  projectId: 'modern-machiavelli',
  storageBucket: 'modern-machiavelli.firebasestorage.app',
  messagingSenderId: '164603972257',
  appId: '1:164603972257:web:701a67c18c0cd6fd893ee0',
};
