// Phones (native builds): keep the anonymous sign-in in AsyncStorage so the
// link to the partner survives restarts.
import type { FirebaseApp } from 'firebase/app';
// @ts-expect-error getReactNativePersistence is only in the React Native build's types.
import { Auth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

export function makeAuth(app: FirebaseApp): Auth {
  return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
}
