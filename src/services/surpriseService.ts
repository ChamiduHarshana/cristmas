import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadString } from 'firebase/storage';
import {
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  storage,
} from '../firebase';
import { DEMO_SURPRISES } from '../data/demoSurprises';
import type { CreateSurpriseInput, SceneType, SurpriseRecord } from '../types/surprise';

const LOCAL_STORAGE_KEY = 'christmas_ar_demo_surprises_v1';

function generateSurpriseId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function readLocalSurprises(): Record<string, SurpriseRecord> {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, SurpriseRecord>;
  } catch {
    return {};
  }
}

function writeLocalSurprises(map: Record<string, SurpriseRecord>): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota error in demo mode
  }
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function mapDocToSurprise(id: string, data: Record<string, unknown>): SurpriseRecord {
  const sceneTypeRaw = String(data.sceneType || 'tree');
  const sceneType: SceneType =
    sceneTypeRaw === 'gift' || sceneTypeRaw === 'snowglobe' ? sceneTypeRaw : 'tree';

  return {
    id,
    creatorUid: String(data.creatorUid || ''),
    senderName: String(data.senderName || 'Secret Santa'),
    recipientName: String(data.recipientName || 'Friend'),
    sceneType,
    wishMessage: String(data.wishMessage || ''),
    secretNote: typeof data.secretNote === 'string' && data.secretNote.length > 0 ? data.secretNote : undefined,
    photoUrl: typeof data.photoUrl === 'string' && data.photoUrl.length > 0 ? data.photoUrl : undefined,
    audioUrl: typeof data.audioUrl === 'string' && data.audioUrl.length > 0 ? data.audioUrl : undefined,
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  };
}

/**
 * Optionally uploads media to Firebase Storage when explicitly enabled via VITE_FIREBASE_USE_STORAGE=true,
 * otherwise stores lightweight compressed data URLs directly in Firestore with zero Storage CORS failures.
 */
async function maybeUploadMediaToStorage(
  surpriseId: string,
  kind: 'photo' | 'audio',
  dataUrl?: string,
): Promise<string | undefined> {
  if (!dataUrl) return undefined;
  if (!storage || import.meta.env.VITE_FIREBASE_USE_STORAGE !== 'true') {
    return dataUrl;
  }
  try {
    const ext = kind === 'photo' ? 'jpg' : 'webm';
    const mediaRef = ref(storage, `surprises/${surpriseId}/${kind}.${ext}`);
    await uploadString(mediaRef, dataUrl, 'data_url');
    return await getDownloadURL(mediaRef);
  } catch {
    return dataUrl;
  }
}

export async function getSurpriseById(id: string): Promise<SurpriseRecord | null> {
  if (DEMO_SURPRISES[id]) {
    return DEMO_SURPRISES[id];
  }

  const localMap = readLocalSurprises();
  if (localMap[id]) {
    return localMap[id];
  }

  if (!isFirebaseConfigured || !db) {
    return null;
  }

  const path = `surprises/${id}`;
  try {
    const snap = await getDoc(doc(db, 'surprises', id));
    if (!snap.exists()) return null;
    return mapDocToSurprise(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listMySurprises(uid: string, isDemoUser: boolean): Promise<SurpriseRecord[]> {
  if (isDemoUser || !isFirebaseConfigured || !db) {
    const localMap = readLocalSurprises();
    return Object.values(localMap)
      .filter((item) => item.creatorUid === uid)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  const path = 'surprises';
  try {
    const q = query(
      collection(db, 'surprises'),
      where('creatorUid', '==', uid),
      limit(30),
    );
    const snap = await getDocs(q);
    const results: SurpriseRecord[] = [];
    snap.forEach((docSnap) => {
      results.push(mapDocToSurprise(docSnap.id, docSnap.data() as Record<string, unknown>));
    });
    return results.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSurprise(
  uid: string,
  input: CreateSurpriseInput,
  isDemoUser: boolean,
): Promise<SurpriseRecord> {
  const id = generateSurpriseId();
  const senderName = input.senderName.trim().slice(0, 80);
  const recipientName = input.recipientName.trim().slice(0, 80);
  const wishMessage = input.wishMessage.trim().slice(0, 1500);
  const secretNote = input.secretNote?.trim().slice(0, 500) || '';

  if (isDemoUser || !isFirebaseConfigured || !db) {
    const now = Date.now();
    const record: SurpriseRecord = {
      id,
      creatorUid: uid,
      senderName,
      recipientName,
      sceneType: input.sceneType,
      wishMessage,
      secretNote: secretNote || undefined,
      photoUrl: input.photoUrl,
      audioUrl: input.audioUrl,
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    };
    const localMap = readLocalSurprises();
    localMap[id] = record;
    writeLocalSurprises(localMap);
    return record;
  }

  const photoUrl = await maybeUploadMediaToStorage(id, 'photo', input.photoUrl);
  const audioUrl = await maybeUploadMediaToStorage(id, 'audio', input.audioUrl);

  const payload: Record<string, unknown> = {
    creatorUid: uid,
    senderName,
    recipientName,
    sceneType: input.sceneType,
    wishMessage,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (secretNote) payload.secretNote = secretNote;
  if (photoUrl) payload.photoUrl = photoUrl;
  if (audioUrl) payload.audioUrl = audioUrl;

  const path = `surprises/${id}`;
  try {
    await setDoc(doc(db, 'surprises', id), payload);
    const now = Date.now();
    return {
      id,
      creatorUid: uid,
      senderName,
      recipientName,
      sceneType: input.sceneType,
      wishMessage,
      secretNote: secretNote || undefined,
      photoUrl,
      audioUrl,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSurpriseById(
  id: string,
  isDemoUser: boolean,
): Promise<void> {
  const localMap = readLocalSurprises();
  if (localMap[id]) {
    delete localMap[id];
    writeLocalSurprises(localMap);
  }

  if (isDemoUser || !isFirebaseConfigured || !db) {
    return;
  }

  const path = `surprises/${id}`;
  try {
    await deleteDoc(doc(db, 'surprises', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
