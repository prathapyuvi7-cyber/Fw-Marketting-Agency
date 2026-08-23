import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, getFirestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

export const getStorageSafe = (): FirebaseStorage | null => {
  try {
    if (firebaseConfig.storageBucket) {
      return getStorage(app, `gs://${firebaseConfig.storageBucket.replace(/^gs:\/\//, '')}`);
    }
    return getStorage(app);
  } catch (err) {
    try {
      return getStorage(app);
    } catch {
      console.warn('Firebase Storage is currently not available in this environment, using Firestore asset fallback.');
      return null;
    }
  }
};

export const storage = getStorageSafe();

// Standard Firestore initialization matching Firebase integration specs
export const db = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

export default app;


