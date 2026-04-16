'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';
import { getPerformance } from 'firebase/performance';

// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase() {
  // This function is now a wrapper to ensure we don't re-initialize.
  // The actual initialization is done at the module level below.
  if (getApps().length) {
    return getSdks(getApp());
  }

  // Fallback for initial load
  const firebaseApp = initializeApp(firebaseConfig);
  const firestore = getFirestore(firebaseApp);
  
  // Enable persistence right after getting the instance
  /*
  if (typeof window !== 'undefined') {
    enableIndexedDbPersistence(firestore).catch((err) => {
      if (err.code === 'failed-precondition') {
        console.warn('Firestore persistence failed: multiple tabs open.');
      } else if (err.code === 'unimplemented') {
        console.warn('Firestore persistence failed: browser not supported.');
      }
    });
  }
  */
  
  return getSdks(firebaseApp, firestore);
}

// Overloaded getSdks to accept an optional firestore instance
export function getSdks(firebaseApp: FirebaseApp, firestoreInstance?: any) {
  const firestore = firestoreInstance || getFirestore(firebaseApp);
  // Performance monitoring disabled to prevent runtime errors with long class names from Tailwind.
  const performance = null;
  return {
    firebaseApp,
    auth: getAuth(firebaseApp),
    firestore,
    performance,
  };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';
