// Web: keep a copy of the shared space in the browser (IndexedDB) so the app
// opens offline and changes made offline are sent when the phone is back online.
import type { FirebaseApp } from 'firebase/app';
import { Firestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

export function makeDb(app: FirebaseApp): Firestore {
  try {
    return initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch {
    // Private browsing or no IndexedDB: fall back to memory only.
    return initializeFirestore(app, {});
  }
}
