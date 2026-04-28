import * as admin from 'firebase-admin';

let initialized = false;

export function initializeFirebase(): void {
  if (initialized) return;

  // In production (Cloud Run), use Application Default Credentials
  // In development, use GOOGLE_APPLICATION_CREDENTIALS env var or service account JSON
  if (process.env.NODE_ENV === 'production' || process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: process.env.FIREBASE_PROJECT_ID,
    });
  } else {
    // Development: use service account from env vars
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

    if (!process.env.FIREBASE_PROJECT_ID || !privateKey || !process.env.FIREBASE_CLIENT_EMAIL) {
      console.warn('Firebase credentials not fully configured. Using emulator or mock mode.');
      admin.initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID || 'resourceiq-dev',
      });
    } else {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          privateKey,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        }),
      });
    }
  }

  initialized = true;
}

export function getFirestoreDb(): admin.firestore.Firestore {
  return admin.firestore();
}

export function getAuth(): admin.auth.Auth {
  return admin.auth();
}

export default admin;
