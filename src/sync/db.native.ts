// Phones (native builds): Firestore keeps its cache in memory. The app's own
// copy (AsyncStorage, via src/store.ts) is what opens offline, and anything
// newer on this phone is sent again when the space next loads.
import type { FirebaseApp } from 'firebase/app';
import { Firestore, initializeFirestore } from 'firebase/firestore';

export function makeDb(app: FirebaseApp): Firestore {
  return initializeFirestore(app, {});
}
