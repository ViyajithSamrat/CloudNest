import { initializeApp, getApps, cert, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

function getAdminApp() {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  // Firebase App Hosting provides default credentials automatically.
  // For local development, set FIREBASE_ADMIN_SERVICE_ACCOUNT env var
  // with the JSON string of your service account key.
  const serviceAccountJson = process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT;

  if (serviceAccountJson) {
    const serviceAccount: ServiceAccount = JSON.parse(serviceAccountJson);
    return initializeApp({ credential: cert(serviceAccount) });
  }

  // Fall back to Application Default Credentials (works in Firebase App Hosting)
  return initializeApp();
}

const adminApp = getAdminApp();

/** Server-side Firestore instance (Firebase Admin SDK) */
export const adminDb = getFirestore(adminApp);
