/**
 * Firebase Initialization & Error Handling Module
 * ---------------------------------------------------------------------------
 * Reads standard Vite environment variables first (for Vercel / Netlify public deployment):
 *   - VITE_FIREBASE_API_KEY
 *   - VITE_FIREBASE_AUTH_DOMAIN
 *   - VITE_FIREBASE_PROJECT_ID
 *   - VITE_FIREBASE_STORAGE_BUCKET
 *   - VITE_FIREBASE_MESSAGING_SENDER_ID
 *   - VITE_FIREBASE_APP_ID
 *   - VITE_FIREBASE_DATABASE_ID (optional, defaults to "(default)" when omitted)
 *
 * Falls back to `firebase-applet-config.json` when present (AI Studio runtime).
 * If neither is configured, exports `isFirebaseConfigured = false` so the app
 * cleanly runs in Demo / Local Fallback Mode without crashing.
 *
 * ---------------------------------------------------------------------------
 * REQUIRED FIRESTORE SECURITY RULES (see also /firestore.rules):
 * ---------------------------------------------------------------------------
 * rules_version = '2';
 * service cloud.firestore {
 *   match /databases/{database}/documents {
 *     match /{document=**} { allow read, write: if false; }
 *
 *     match /surprises/{surpriseId} {
 *       // Public single-document GET so anyone with ?id=<docId> can view immediately without login
 *       allow get: if surpriseId.size() >= 4 && surpriseId.size() <= 128 && surpriseId.matches('^[a-zA-Z0-9_\\-]+$');
 *
 *       // Only the authenticated owner can query their own "My Sent Surprises" list
 *       allow list: if request.auth != null && resource.data.creatorUid == request.auth.uid;
 *
 *       // Only authenticated, verified owners can create/update/delete their own surprises
 *       allow create: if request.auth != null
 *         && request.auth.token.email_verified == true
 *         && request.resource.data.creatorUid == request.auth.uid
 *         && request.resource.data.createdAt == request.time
 *         && request.resource.data.updatedAt == request.time;
 *       allow update: if request.auth != null
 *         && request.auth.token.email_verified == true
 *         && resource.data.creatorUid == request.auth.uid
 *         && request.resource.data.creatorUid == resource.data.creatorUid;
 *       allow delete: if request.auth != null
 *         && request.auth.token.email_verified == true
 *         && resource.data.creatorUid == request.auth.uid;
 *     }
 *   }
 * }
 *
 * ---------------------------------------------------------------------------
 * REQUIRED FIREBASE STORAGE SECURITY RULES (when VITE_FIREBASE_USE_STORAGE=true):
 * ---------------------------------------------------------------------------
 * rules_version = '2';
 * service firebase.storage {
 *   match /b/{bucket}/o {
 *     match /surprises/{surpriseId}/{fileName} {
 *       // Public read so recipients can view photos and hear voice notes without login
 *       allow read: if true;
 *
 *       // Authenticated users can upload bounded images/audio (max 2MB) for their surprises
 *       allow write: if request.auth != null
 *         && request.auth.token.email_verified == true
 *         && request.resource.size < 2 * 1024 * 1024
 *         && (request.resource.contentType.matches('image/.*')
 *             || request.resource.contentType.matches('audio/.*'));
 *     }
 *   }
 * }
 */

import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import appletConfig from '../firebase-applet-config.json';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

interface FirebaseRuntimeConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  firestoreDatabaseId?: string;
}

function readEnvConfig(): FirebaseRuntimeConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID;

  if (apiKey && authDomain && projectId && appId) {
    return {
      apiKey,
      authDomain,
      projectId,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || `${projectId}.firebasestorage.app`,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
      appId,
      firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID || undefined,
    };
  }
  return null;
}

function readAppletConfig(): FirebaseRuntimeConfig | null {
  if (
    appletConfig &&
    typeof appletConfig.apiKey === 'string' &&
    appletConfig.apiKey.length > 0 &&
    typeof appletConfig.projectId === 'string' &&
    appletConfig.projectId.length > 0 &&
    appletConfig.projectId !== 'remixed-project-id'
  ) {
    return {
      apiKey: appletConfig.apiKey,
      authDomain: appletConfig.authDomain,
      projectId: appletConfig.projectId,
      storageBucket: appletConfig.storageBucket,
      messagingSenderId: appletConfig.messagingSenderId,
      appId: appletConfig.appId,
      firestoreDatabaseId: appletConfig.firestoreDatabaseId,
    };
  }
  return null;
}

const envCfg = readEnvConfig();
const appletCfg = envCfg ? null : readAppletConfig();
const resolvedConfig = envCfg || appletCfg;

export const firebaseConfigSource: 'env' | 'applet' | 'none' = envCfg
  ? 'env'
  : appletCfg
    ? 'applet'
    : 'none';

export const isFirebaseConfigured = Boolean(resolvedConfig);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (resolvedConfig) {
  app = initializeApp({
    apiKey: resolvedConfig.apiKey,
    authDomain: resolvedConfig.authDomain,
    projectId: resolvedConfig.projectId,
    storageBucket: resolvedConfig.storageBucket,
    messagingSenderId: resolvedConfig.messagingSenderId,
    appId: resolvedConfig.appId,
  });

  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });

  db = resolvedConfig.firestoreDatabaseId
    ? getFirestore(app, resolvedConfig.firestoreDatabaseId)
    : getFirestore(app);

  storage = getStorage(app);
}

export { app, auth, db, storage, googleProvider };

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
