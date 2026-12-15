import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, signInAnonymously, onAuthStateChanged, type User } from "firebase/auth";

export const firebaseConfig = {
  apiKey: "AIzaSyDGKtvAbKCxQJyiBRWnKfXf8n0qN6uN-8k",
  authDomain: "dinner-table-43e7a.firebaseapp.com",
  projectId: "dinner-table-43e7a",
  storageBucket: "dinner-table-43e7a.firebasestorage.app",
  messagingSenderId: "587784237623",
  appId: "1:587784237623:web:f02baf475fc504af4505b2",
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

let authPromise: Promise<User> | null = null;

/**
 * Silent anonymous sign-in required for Firestore write rules (no login UI needed).
 */
export function ensureAnonymousAuth(): Promise<User> {
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  if (!authPromise) {
    authPromise = new Promise((resolve, reject) => {
      const unsub = onAuthStateChanged(auth, (user) => {
        if (user) {
          unsub();
          resolve(user);
        }
      });
      signInAnonymously(auth)
        .then((cred) => {
          unsub();
          resolve(cred.user);
        })
        .catch((err) => {
          unsub();
          authPromise = null;
          reject(err);
        });
    });
  }
  return authPromise;
}
