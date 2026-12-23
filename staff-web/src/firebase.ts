import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import {
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  getDownloadURL,
  getStorage,
  listAll,
  ref,
  uploadBytes,
} from 'firebase/storage';
import type {
  StaffAccessRequestRecord,
  StaffAccountRecord,
  CoffeeDrinkRecord,
  ContactMessageRecord,
  EventRsvpRecord,
  FunctionBookingRecord,
  MenuCategory,
  MenuOrderRecord,
  MenuItemRecord,
  ServiceCatalogueRecord,
  ServiceType,
  StaffMemberRecord,
  StaffRole,
  CafeMediaItem,
  CafeTableRecord,
} from './types';

export const BOOTSTRAPPED_OWNER_EMAIL = 'bakayise.developers@gmail.com';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
  isSupported()
    .then((supported) => {
      if (supported) {
        getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics is optional; ignore if blocked by browser privacy settings
    });
}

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;

export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
    console.warn('Firestore connection check:', error);
  }
}

export type CafeOpenOverride = 'auto' | 'open' | 'closed';

export async function getCafeOpenOverride(): Promise<CafeOpenOverride> {
  try {
    const snapshot = await getDoc(doc(db, 'siteSettings', 'cafeOpenStatus'));
    const mode = snapshot.data()?.mode;
    return mode === 'open' || mode === 'closed' ? mode : 'auto';
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'siteSettings/cafeOpenStatus');
  }
}

export async function setCafeOpenOverride(mode: CafeOpenOverride): Promise<void> {
  try {
    await setDoc(doc(db, 'siteSettings', 'cafeOpenStatus'), {
      mode,
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser?.uid || '',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'siteSettings/cafeOpenStatus');
  }
}

function makeDocId(prefix: string, title: string): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${slug || 'item'}-${suffix}`.slice(0, 120);
}

function sanitizeStringArray(values: string[], maxItems: number, maxLen: number): string[] {
  return values
    .map((v) => v.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizeCafeMediaItems(values: CafeMediaItem[] | undefined): CafeMediaItem[] {
  return (Array.isArray(values) ? values : []).slice(0, 12).flatMap((item) => {
    const url = typeof item?.url === 'string' ? item.url.trim().slice(0, 2000) : '';
    if (!url || !/^https?:\/\//i.test(url)) return [];
    return [{ url, type: item.type === 'video' ? 'video' : 'image' }];
  });
}

function parseCafeMediaItems(value: unknown): CafeMediaItem[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 12).flatMap((item: unknown): CafeMediaItem[] => {
    if (!item || typeof item !== 'object') return [];
    const candidate = item as { url?: unknown; type?: unknown };
    if (typeof candidate.url !== 'string' || !candidate.url.trim()) return [];
    return [{ url: candidate.url, type: candidate.type === 'video' ? 'video' : 'image' }];
  });
}

// --- Email & Password Authentication ---

export async function signInStaff(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function registerStaffAccount(
  displayName: string,
  email: string,
  password: string
): Promise<User> {
  const cleanName = displayName.trim().slice(0, 120);
  if (!cleanName) {
    throw new Error('Please enter your full name.');
  }
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(cred.user, { displayName: cleanName });
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutStaff(): Promise<void> {
  await signOut(auth);
}

export async function checkStaffAccess(user: User): Promise<boolean> {
  if (!user.emailVerified) {
    await user.reload();
  }
  if (!user.emailVerified) return false;

  // Refresh the JWT ID token so Firestore security rules immediately see email_verified == true
  await user.getIdToken(true);

  const email = (user.email || '').toLowerCase();
  if (email === BOOTSTRAPPED_OWNER_EMAIL) {
    const accountRef = doc(db, 'admins', user.uid);
    try {
      const snap = await getDoc(accountRef);
      if (!snap.exists()) {
        await setDoc(accountRef, {
          email: user.email || BOOTSTRAPPED_OWNER_EMAIL,
          displayName: (user.displayName || 'Life Café Owner').slice(0, 120),
          role: 'owner',
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      console.warn('Could not sync bootstrapped owner record:', err);
    }
    return true;
  }

  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `admins/${user.uid}`);
  }
}

export async function getStaffAccessRequest(
  uid: string
): Promise<StaffAccessRequestRecord | null> {
  const path = `adminRequests/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'adminRequests', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: snap.id,
      uid: String(d.uid || uid),
      email: String(d.email || ''),
      displayName: String(d.displayName || ''),
      status: (d.status as StaffAccessRequestRecord['status']) || 'pending',
      createdAt: d.createdAt,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function submitStaffAccessRequest(user: User): Promise<void> {
  if (!user.emailVerified) {
    await user.reload();
  }
  if (!user.email || !user.emailVerified) {
    throw new Error('Please verify your email before requesting staff access.');
  }
  await user.getIdToken(true);
  const path = `adminRequests/${user.uid}`;
  try {
    await setDoc(doc(db, 'adminRequests', user.uid), {
      uid: user.uid,
      email: user.email.slice(0, 160),
      displayName: (user.displayName || user.email.split('@')[0] || 'Staff Member').slice(0, 120),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// --- Menu Items CRUD ---

export async function listMenuItems(): Promise<MenuItemRecord[]> {
  const path = 'menuItems';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        category: (data.category as MenuCategory) || 'breakfast',
        price: Number(data.price) || 0,
        description: String(data.description || ''),
        imageUrl: String(data.imageUrl || ''),
        mediaItems: parseCafeMediaItems(data.mediaItems),
        isPopular: Boolean(data.isPopular),
        isSignature: Boolean(data.isSignature),
        isVegetarian: Boolean(data.isVegetarian),
        isSpicy: Boolean(data.isSpicy),
        isAvailable: data.isAvailable !== false,
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        options: Array.isArray(data.options) ? data.options.map(String) : [],
        sizes: Array.isArray(data.sizes) ? data.sizes.filter((size: any) => size && typeof size.label === 'string').map((size: any) => ({ label: String(size.label), priceDelta: Number(size.priceDelta) || 0, description: String(size.description || ''), imageUrl: String(size.imageUrl || '') })) : [],
        stockQuantity: typeof data.stockQuantity === 'number' ? Math.max(0, data.stockQuantity) : null,
        choiceGroups: Array.isArray(data.choiceGroups) ? data.choiceGroups.filter((group: any) => group && typeof group.name === 'string').map((group: any) => ({ name: String(group.name), minSelections: Number(group.minSelections) || 0, maxSelections: Math.max(1, Number(group.maxSelections) || 1), options: Array.isArray(group.options) ? group.options.filter((option: any) => option && typeof option.label === 'string').map((option: any) => ({ label: String(option.label), priceDelta: Number(option.priceDelta) || 0 })) : [] })) : [],
        createdBy: String(data.createdBy || ''),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createMenuItem(input: {
  name: string;
  category: MenuCategory;
  price: number;
  description: string;
  imageUrl: string;
  mediaItems: CafeMediaItem[];
  isPopular: boolean;
  isSignature: boolean;
  isVegetarian: boolean;
  isSpicy: boolean;
  isAvailable: boolean;
  tags: string[];
  options: string[];
  sizes: MenuItemRecord['sizes'];
  stockQuantity: number | null;
  choiceGroups: MenuItemRecord['choiceGroups'];
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in.');
  const name = input.name.trim().slice(0, 150);
  const description = input.description.trim().slice(0, 1000);
  if (!name) throw new Error('Menu item name is required.');
  if (!description) throw new Error('Description is required.');

  const id = makeDocId('menu', name);
  const path = `menuItems/${id}`;
  try {
    await setDoc(doc(db, 'menuItems', id), {
      name,
      category: input.category,
      price: Math.max(0, Math.min(100000, Number(input.price) || 0)),
      description,
      imageUrl: sanitizeCafeMediaItems(input.mediaItems).find((media) => media.type === 'image')?.url.slice(0, 1000) || input.imageUrl.trim().slice(0, 1000),
      mediaItems: sanitizeCafeMediaItems(input.mediaItems),
      isPopular: Boolean(input.isPopular),
      isSignature: Boolean(input.isSignature),
      isVegetarian: Boolean(input.isVegetarian),
      isSpicy: Boolean(input.isSpicy),
      isAvailable: Boolean(input.isAvailable),
      tags: sanitizeStringArray(input.tags, 10, 60),
      options: sanitizeStringArray(input.options, 15, 80),
      sizes: input.sizes.slice(0, 12).map((size) => ({ label: size.label.trim().slice(0, 50), priceDelta: Math.max(0, Math.min(100000, Number(size.priceDelta) || 0)), description: size.description.trim().slice(0, 250), imageUrl: String(size.imageUrl || '').trim().slice(0, 1000) })).filter((size) => size.label),
      stockQuantity: input.stockQuantity == null ? null : Math.max(0, Math.min(100000, Math.round(Number(input.stockQuantity) || 0))),
      choiceGroups: input.choiceGroups.slice(0, 8).map((group) => ({ name: group.name.trim().slice(0, 50), minSelections: Math.max(0, Math.min(20, Math.round(group.minSelections))), maxSelections: Math.max(1, Math.min(20, Math.round(group.maxSelections))), options: group.options.slice(0, 20).map((option) => ({ label: option.label.trim().slice(0, 80), priceDelta: Math.max(0, Math.min(100000, Number(option.priceDelta) || 0)) })).filter((option) => option.label) })).filter((group) => group.name && group.options.length),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateMenuItem(
  id: string,
  input: Omit<MenuItemRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const name = input.name.trim().slice(0, 150);
  const description = input.description.trim().slice(0, 1000);
  if (!name) throw new Error('Menu item name is required.');
  if (!description) throw new Error('Description is required.');

  const path = `menuItems/${id}`;
  try {
    await updateDoc(doc(db, 'menuItems', id), {
      name,
      category: input.category,
      price: Math.max(0, Math.min(100000, Number(input.price) || 0)),
      description,
      imageUrl: sanitizeCafeMediaItems(input.mediaItems).find((media) => media.type === 'image')?.url.slice(0, 1000) || input.imageUrl.trim().slice(0, 1000),
      mediaItems: sanitizeCafeMediaItems(input.mediaItems),
      isPopular: Boolean(input.isPopular),
      isSignature: Boolean(input.isSignature),
      isVegetarian: Boolean(input.isVegetarian),
      isSpicy: Boolean(input.isSpicy),
      isAvailable: Boolean(input.isAvailable),
      tags: sanitizeStringArray(input.tags, 10, 60),
      options: sanitizeStringArray(input.options, 15, 80),
      sizes: input.sizes.slice(0, 12).map((size) => ({ label: size.label.trim().slice(0, 50), priceDelta: Math.max(0, Math.min(100000, Number(size.priceDelta) || 0)), description: size.description.trim().slice(0, 250), imageUrl: String(size.imageUrl || '').trim().slice(0, 1000) })).filter((size) => size.label),
      stockQuantity: input.stockQuantity == null ? null : Math.max(0, Math.min(100000, Math.round(Number(input.stockQuantity) || 0))),
      choiceGroups: input.choiceGroups.slice(0, 8).map((group) => ({ name: group.name.trim().slice(0, 50), minSelections: Math.max(0, Math.min(20, Math.round(group.minSelections))), maxSelections: Math.max(1, Math.min(20, Math.round(group.maxSelections))), options: group.options.slice(0, 20).map((option) => ({ label: option.label.trim().slice(0, 80), priceDelta: Math.max(0, Math.min(100000, Number(option.priceDelta) || 0)) })).filter((option) => option.label) })).filter((group) => group.name && group.options.length),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteMenuItem(id: string): Promise<void> {
  const path = `menuItems/${id}`;
  try {
    await deleteDoc(doc(db, 'menuItems', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Coffee & Signature Drinks CRUD ---

export async function listCoffeeDrinks(): Promise<CoffeeDrinkRecord[]> {
  const path = 'coffeeDrinks';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        price: Number(data.price) || 0,
        description: String(data.description || ''),
        imageUrl: String(data.imageUrl || ''),
        mediaItems: parseCafeMediaItems(data.mediaItems),
        caffeineLevel: (data.caffeineLevel as CoffeeDrinkRecord['caffeineLevel']) || 'medium',
        temp: (data.temp as CoffeeDrinkRecord['temp']) || 'hot',
        isSignature: Boolean(data.isSignature),
        isAvailable: data.isAvailable !== false,
        flavorNotes: Array.isArray(data.flavorNotes) ? data.flavorNotes.map(String) : [],
        sizes: Array.isArray(data.sizes) ? data.sizes.filter((size: any) => size && typeof size.label === 'string').map((size: any) => ({ label: String(size.label), priceDelta: Number(size.priceDelta) || 0, description: String(size.description || ''), imageUrl: String(size.imageUrl || '') })) : [],
        stockQuantity: typeof data.stockQuantity === 'number' ? Math.max(0, data.stockQuantity) : null,
        choiceGroups: Array.isArray(data.choiceGroups) ? data.choiceGroups.filter((group: any) => group && typeof group.name === 'string').map((group: any) => ({ name: String(group.name), minSelections: Number(group.minSelections) || 0, maxSelections: Math.max(1, Number(group.maxSelections) || 1), options: Array.isArray(group.options) ? group.options.filter((option: any) => option && typeof option.label === 'string').map((option: any) => ({ label: String(option.label), priceDelta: Number(option.priceDelta) || 0 })) : [] })) : [],
        createdBy: String(data.createdBy || ''),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createCoffeeDrink(input: {
  name: string;
  price: number;
  description: string;
  imageUrl: string;
  mediaItems: CafeMediaItem[];
  caffeineLevel: 'high' | 'medium' | 'decaf';
  temp: 'hot' | 'iced' | 'both';
  isSignature: boolean;
  isAvailable: boolean;
  flavorNotes: string[];
  sizes: CoffeeDrinkRecord['sizes'];
  stockQuantity: number | null;
  choiceGroups: CoffeeDrinkRecord['choiceGroups'];
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in.');
  const name = input.name.trim().slice(0, 150);
  const description = input.description.trim().slice(0, 1000);
  if (!name) throw new Error('Drink name is required.');
  if (!description) throw new Error('Description is required.');

  const id = makeDocId('drink', name);
  const path = `coffeeDrinks/${id}`;
  try {
    await setDoc(doc(db, 'coffeeDrinks', id), {
      name,
      price: Math.max(0, Math.min(100000, Number(input.price) || 0)),
      description,
      imageUrl: sanitizeCafeMediaItems(input.mediaItems).find((media) => media.type === 'image')?.url.slice(0, 1000) || input.imageUrl.trim().slice(0, 1000),
      mediaItems: sanitizeCafeMediaItems(input.mediaItems),
      caffeineLevel: input.caffeineLevel,
      temp: input.temp,
      isSignature: Boolean(input.isSignature),
      isAvailable: Boolean(input.isAvailable),
      flavorNotes: sanitizeStringArray(input.flavorNotes, 10, 60),
      sizes: input.sizes.slice(0, 12).map((size) => ({ label: size.label.trim().slice(0, 50), priceDelta: Math.max(0, Math.min(100000, Number(size.priceDelta) || 0)), description: size.description.trim().slice(0, 250), imageUrl: String(size.imageUrl || '').trim().slice(0, 1000) })).filter((size) => size.label),
      stockQuantity: input.stockQuantity == null ? null : Math.max(0, Math.min(100000, Math.round(Number(input.stockQuantity) || 0))),
      choiceGroups: input.choiceGroups.slice(0, 8).map((group) => ({ name: group.name.trim().slice(0, 50), minSelections: Math.max(0, Math.min(20, Math.round(group.minSelections))), maxSelections: Math.max(1, Math.min(20, Math.round(group.maxSelections))), options: group.options.slice(0, 20).map((option) => ({ label: option.label.trim().slice(0, 80), priceDelta: Math.max(0, Math.min(100000, Number(option.priceDelta) || 0)) })).filter((option) => option.label) })).filter((group) => group.name && group.options.length),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCoffeeDrink(
  id: string,
  input: Omit<CoffeeDrinkRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const name = input.name.trim().slice(0, 150);
  const description = input.description.trim().slice(0, 1000);
  if (!name) throw new Error('Drink name is required.');
  if (!description) throw new Error('Description is required.');

  const path = `coffeeDrinks/${id}`;
  try {
    await updateDoc(doc(db, 'coffeeDrinks', id), {
      name,
      price: Math.max(0, Math.min(100000, Number(input.price) || 0)),
      description,
      imageUrl: sanitizeCafeMediaItems(input.mediaItems).find((media) => media.type === 'image')?.url.slice(0, 1000) || input.imageUrl.trim().slice(0, 1000),
      mediaItems: sanitizeCafeMediaItems(input.mediaItems),
      caffeineLevel: input.caffeineLevel,
      temp: input.temp,
      isSignature: Boolean(input.isSignature),
      isAvailable: Boolean(input.isAvailable),
      flavorNotes: sanitizeStringArray(input.flavorNotes, 10, 60),
      sizes: input.sizes.slice(0, 12).map((size) => ({ label: size.label.trim().slice(0, 50), priceDelta: Math.max(0, Math.min(100000, Number(size.priceDelta) || 0)), description: size.description.trim().slice(0, 250), imageUrl: String(size.imageUrl || '').trim().slice(0, 1000) })).filter((size) => size.label),
      stockQuantity: input.stockQuantity == null ? null : Math.max(0, Math.min(100000, Math.round(Number(input.stockQuantity) || 0))),
      choiceGroups: input.choiceGroups.slice(0, 8).map((group) => ({ name: group.name.trim().slice(0, 50), minSelections: Math.max(0, Math.min(20, Math.round(group.minSelections))), maxSelections: Math.max(1, Math.min(20, Math.round(group.maxSelections))), options: group.options.slice(0, 20).map((option) => ({ label: option.label.trim().slice(0, 80), priceDelta: Math.max(0, Math.min(100000, Number(option.priceDelta) || 0)) })).filter((option) => option.label) })).filter((group) => group.name && group.options.length),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCoffeeDrink(id: string): Promise<void> {
  const path = `coffeeDrinks/${id}`;
  try {
    await deleteDoc(doc(db, 'coffeeDrinks', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Services Catalogues CRUD (Catering, Venues, Coffee Bar, Events) ---

export async function listServiceCatalogues(): Promise<ServiceCatalogueRecord[]> {
  const path = 'serviceCatalogues';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        serviceType: (data.serviceType as ServiceType) || 'catering',
        price: Number(data.price) || 0,
        priceUnit: String(data.priceUnit || ''),
        serves: String(data.serves || ''),
        description: String(data.description || ''),
        imageUrl: String(data.imageUrl || ''),
        mediaItems: parseCafeMediaItems(data.mediaItems),
        highlights: Array.isArray(data.highlights) ? data.highlights.map(String) : [],
        isActive: data.isActive !== false,
        createdBy: String(data.createdBy || ''),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createServiceCatalogue(input: {
  title: string;
  serviceType: ServiceType;
  price: number;
  priceUnit: string;
  serves: string;
  description: string;
  imageUrl: string;
  mediaItems: CafeMediaItem[];
  highlights: string[];
  isActive: boolean;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in.');
  const title = input.title.trim().slice(0, 150);
  const description = input.description.trim().slice(0, 1500);
  if (!title) throw new Error('Service title is required.');
  if (!description) throw new Error('Description is required.');

  const id = makeDocId('svc', title);
  const path = `serviceCatalogues/${id}`;
  try {
    await setDoc(doc(db, 'serviceCatalogues', id), {
      title,
      serviceType: input.serviceType,
      price: Math.max(0, Math.min(1000000, Number(input.price) || 0)),
      priceUnit: input.priceUnit.trim().slice(0, 60),
      serves: input.serves.trim().slice(0, 80),
      description,
      imageUrl: sanitizeCafeMediaItems(input.mediaItems).find((media) => media.type === 'image')?.url.slice(0, 1000) || input.imageUrl.trim().slice(0, 1000),
      mediaItems: sanitizeCafeMediaItems(input.mediaItems),
      highlights: sanitizeStringArray(input.highlights, 15, 100),
      isActive: Boolean(input.isActive),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateServiceCatalogue(
  id: string,
  input: Omit<ServiceCatalogueRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const title = input.title.trim().slice(0, 150);
  const description = input.description.trim().slice(0, 1500);
  if (!title) throw new Error('Service title is required.');
  if (!description) throw new Error('Description is required.');

  const path = `serviceCatalogues/${id}`;
  try {
    await updateDoc(doc(db, 'serviceCatalogues', id), {
      title,
      serviceType: input.serviceType,
      price: Math.max(0, Math.min(1000000, Number(input.price) || 0)),
      priceUnit: input.priceUnit.trim().slice(0, 60),
      serves: input.serves.trim().slice(0, 80),
      description,
      imageUrl: sanitizeCafeMediaItems(input.mediaItems).find((media) => media.type === 'image')?.url.slice(0, 1000) || input.imageUrl.trim().slice(0, 1000),
      mediaItems: sanitizeCafeMediaItems(input.mediaItems),
      highlights: sanitizeStringArray(input.highlights, 15, 100),
      isActive: Boolean(input.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteServiceCatalogue(id: string): Promise<void> {
  const path = `serviceCatalogues/${id}`;
  try {
    await deleteDoc(doc(db, 'serviceCatalogues', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Firebase Storage Media Listing ---

export interface StorageImageOption {
  name: string;
  url: string;
}

export interface StorageMediaOption extends StorageImageOption {
  type: 'image' | 'video';
}

let cachedStorageImagesPromise: Promise<StorageImageOption[]> | null = null;

export async function listStorageImages(forceRefresh = false): Promise<StorageImageOption[]> {
  if (forceRefresh) {
    cachedStorageImagesPromise = null;
  }
  if (!cachedStorageImagesPromise) {
    cachedStorageImagesPromise = (async () => {
      try {
        const res = await listAll(ref(storage, 'cafe-media/images'));
        const settled = await Promise.allSettled(
          res.items.map(async (itemRef) => ({
            name: itemRef.name,
            url: await getDownloadURL(itemRef),
          }))
        );
        return settled
          .filter((r): r is PromiseFulfilledResult<StorageImageOption> => r.status === 'fulfilled')
          .map((r) => r.value);
      } catch (err) {
        console.warn('Could not list Firebase Storage images:', err);
        return [];
      }
    })();
  }
  return cachedStorageImagesPromise;
}

let cachedStorageMediaPromise: Promise<StorageMediaOption[]> | null = null;

export async function listStorageMediaOptions(forceRefresh = false): Promise<StorageMediaOption[]> {
  if (forceRefresh) cachedStorageMediaPromise = null;
  if (!cachedStorageMediaPromise) {
    cachedStorageMediaPromise = Promise.all(
      (['images', 'videos'] as const).map(async (folder) => {
        const result = await listAll(ref(storage, `cafe-media/${folder}`));
        const settled = await Promise.allSettled(result.items.map(async (itemRef) => ({
          name: itemRef.name,
          url: await getDownloadURL(itemRef),
          type: folder === 'videos' ? 'video' as const : 'image' as const,
        })));
        return settled.flatMap((entry) => entry.status === 'fulfilled' ? [entry.value] : []);
      })
    ).then(([images, videos]) => [...images, ...videos]);
  }
  return cachedStorageMediaPromise;
}

export async function uploadCafeMediaFiles(files: File[]): Promise<StorageMediaOption[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to upload media.');
  const uploads = files.slice(0, 12).map(async (file) => {
    const type: CafeMediaItem['type'] = file.type.startsWith('video/') ? 'video' : 'image';
    if (!file.type.startsWith('video/') && !file.type.startsWith('image/')) throw new Error(`${file.name} is not an image or video.`);
    if (file.size > 100 * 1024 * 1024) throw new Error(`${file.name} exceeds the 100 MB upload limit.`);
    const folder = type === 'video' ? 'videos' : 'images';
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-100) || 'media-file';
    const fileRef = ref(storage, `cafe-media/${folder}/${Date.now()}-${crypto.randomUUID()}-${safeName}`);
    const uploaded = await uploadBytes(fileRef, file, { contentType: file.type });
    return { name: file.name, url: await getDownloadURL(uploaded.ref), type };
  });
  const result = await Promise.all(uploads);
  cachedStorageMediaPromise = null;
  return result;
}

function findStorageImageBySlug(images: StorageImageOption[], slug: string): string {
  return images.find((img) => img.name.toLowerCase().includes(slug.toLowerCase()))?.url || '';
}

// --- One-Click Starter Catalogue Seeding (Staff-triggered only) ---

export async function seedStarterCatalogues(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in.');

  const storageImages = await listStorageImages();
  const batch = writeBatch(db);

  batch.set(doc(db, 'menuItems', 'starter-life-breakfast'), {
    name: 'Life Breakfast',
    category: 'breakfast',
    price: 89,
    description:
      '2 eggs, 2 rashers of bacon, 2 mini cheese grillers, grilled tomato & thick toasted signature homemade bread.',
    imageUrl: findStorageImageBySlug(storageImages, 'life-breakfast'),
    isPopular: true,
    isSignature: true,
    isVegetarian: false,
    isSpicy: false,
    isAvailable: true,
    tags: ['Hearty', 'Signature Bread', 'Best Seller'],
    options: ['Add Avocado (+R15)', 'Extra Bacon (+R12)'],
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'menuItems', 'starter-chicken-quesadilla'), {
    name: 'Chicken Quesadilla',
    category: 'lunch',
    price: 129,
    description:
      'Toasted tortilla wrap filled with sizzling chicken strips, bell peppers, onions, 2 melted cheeses, and Life sauce.',
    imageUrl: findStorageImageBySlug(storageImages, 'chicken-quesadilla'),
    isPopular: true,
    isSignature: true,
    isVegetarian: false,
    isSpicy: false,
    isAvailable: true,
    tags: ['Cheesy', 'Sizzling Chicken'],
    options: ['Add Fries 120g (+R18)'],
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'coffeeDrinks', 'starter-dirty-chai'), {
    name: 'Signature Dirty Chai Latte',
    price: 45,
    description:
      'Spiced authentic masala chai infused with a rich double shot of specialty espresso and velvety micro-foamed milk.',
    imageUrl: findStorageImageBySlug(storageImages, 'dirty-chai'),
    caffeineLevel: 'high',
    temp: 'both',
    isSignature: true,
    isAvailable: true,
    flavorNotes: ['Cinnamon', 'Cardamom', 'Rich Espresso', 'Silky Vanilla'],
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'serviceCatalogues', 'starter-morning-platter'), {
    title: 'Morning Fellowship & Breakfast Platter',
    serviceType: 'catering',
    price: 110,
    priceUnit: 'per person',
    serves: '8 - 10 people',
    description:
      'Selection of mini breakfast quesadillas, sunrise avo toasties, mini bacon buns, and fresh fruit skewers.',
    imageUrl: findStorageImageBySlug(storageImages, 'catering-morning-platter'),
    highlights: ['Mini Breakfast Quesadillas', 'Sunrise Avo Toasties', 'Bacon & Cheese Buns', 'Fresh Juices'],
    isActive: true,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'serviceCatalogues', 'starter-main-atrium'), {
    title: 'Main Café Atrium',
    serviceType: 'venue',
    price: 1500,
    priceUnit: 'half-day venue hire',
    serves: 'Up to 60 guests',
    description:
      'Acoustic timber-slat architecture with long oak tables, dedicated power points, and free high-speed guest Wi-Fi.',
    imageUrl: findStorageImageBySlug(storageImages, 'venue-preview'),
    highlights: ['Up to 60 Guests', 'Free High-Speed Wi-Fi', 'Barista Coffee Bar Access'],
    isActive: true,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'starterCatalogues');
  }
}

// --- Customer Inquiries, Bookings, Messages, RSVPs ---

export async function listMenuOrders(): Promise<MenuOrderRecord[]> {
  const path = 'menuOrders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        queueNumber: String(data.queueNumber || ''),
        customerName: String(data.customerName || ''),
        phone: String(data.phone || ''),
        notes: String(data.notes || ''),
        items: Array.isArray(data.items) ? data.items : [],
        estimatedTotal: Number(data.estimatedTotal) || 0,
        email: String(data.email || ''),
        paymentStatus: (data.paymentStatus as MenuOrderRecord['paymentStatus']) || 'not_recorded',
        fulfillment: (data.fulfillment === 'dine-in' ? 'dine-in' : data.fulfillment === 'delivery' ? 'delivery' : data.fulfillment === 'pickup' ? 'pickup' : undefined) as MenuOrderRecord['fulfillment'],
        deliveryAddress: String(data.deliveryAddress || ''),
        arrivalDate: String(data.arrivalDate || ''),
        arrivalTime: String(data.arrivalTime || ''),
        source: String(data.source || 'website'),
        cancellationRequested: data.cancellationRequested === true,
        assignedChefId: String(data.assignedChefId || ''),
        assignedChefName: String(data.assignedChefName || ''),
        status: (data.status as MenuOrderRecord['status']) || 'placed',
        createdAt: data.createdAt,
      };
    }).sort((a, b) => {
      const time = (value: unknown) => {
        if (typeof value !== 'object' || value === null || !('toMillis' in value)) return 0;
        const toMillis = (value as { toMillis?: () => number }).toMillis;
        return typeof toMillis === 'function' ? toMillis.call(value) : 0;
      };
      return Number(b.paymentStatus === 'paid') - Number(a.paymentStatus === 'paid') || time(b.createdAt) - time(a.createdAt);
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateMenuOrderStatus(
  id: string,
  status: MenuOrderRecord['status']
): Promise<void> {
  const path = `menuOrders/${id}`;
  try {
    await updateDoc(doc(db, 'menuOrders', id), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateMenuOrderChef(id: string, chefId: string, chefName: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'menuOrders', id), { assignedChefId: chefId, assignedChefName: chefName });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `menuOrders/${id}`);
  }
}

export async function deleteMenuOrder(id: string): Promise<void> {
  const path = `menuOrders/${id}`;
  try {
    await deleteDoc(doc(db, 'menuOrders', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function listFunctionBookings(): Promise<FunctionBookingRecord[]> {
  const path = 'functionBookings';
  try {
    const [bookingSnap, cateringSnap] = await Promise.all([
      getDocs(query(collection(db, 'functionBookings'), orderBy('createdAt', 'desc'), limit(100))),
      getDocs(query(collection(db, 'cateringOrders'), orderBy('createdAt', 'desc'), limit(100))),
    ]);
    return [...bookingSnap.docs.map((d) => ({ d, collectionPath: 'functionBookings' as const })), ...cateringSnap.docs.map((d) => ({ d, collectionPath: 'cateringOrders' as const }))].map(({ d, collectionPath }) => {
      const data = d.data();
      return {
        id: d.id,
        collectionPath,
        name: String(data.name || ''),
        email: String(data.email || ''),
        phone: String(data.phone || ''),
        eventDate: String(data.eventDate || ''),
        eventTime: String(data.eventTime || ''),
        guests: Number(data.guests) || 0,
        eventType: String(data.eventType || ''),
        notes: String(data.notes || ''),
        selectedPlatters: Array.isArray(data.selectedPlatters)
          ? data.selectedPlatters.map(String)
          : [],
        source: String(data.source || 'website'),
        assignedWaiterId: typeof data.assignedWaiterId === 'string' ? data.assignedWaiterId : null,
        assignedWaiterName: String(data.assignedWaiterName || ''),
        assignmentStatus: String(data.assignmentStatus || ''),
        status: (data.status as FunctionBookingRecord['status']) || 'pending',
        createdAt: data.createdAt,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateFunctionBookingStatus(
  id: string,
  status: FunctionBookingRecord['status'],
  collectionPath: FunctionBookingRecord['collectionPath'] = 'functionBookings'
): Promise<void> {
  const path = `${collectionPath}/${id}`;
  try {
    await updateDoc(doc(db, collectionPath, id), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateFunctionBookingWaiter(id: string, waiterId: string, waiterName: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'functionBookings', id), {
      assignedWaiterId: waiterId,
      assignedWaiterName: waiterName,
      assignmentStatus: 'assigned',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `functionBookings/${id}`);
  }
}

export async function deleteFunctionBooking(id: string, collectionPath: FunctionBookingRecord['collectionPath'] = 'functionBookings'): Promise<void> {
  const path = `${collectionPath}/${id}`;
  try {
    await deleteDoc(doc(db, collectionPath, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function listContactMessages(): Promise<ContactMessageRecord[]> {
  const path = 'contactMessages';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        email: String(data.email || ''),
        subject: String(data.subject || ''),
        message: String(data.message || ''),
        status: (data.status as ContactMessageRecord['status']) || 'unread',
        createdAt: data.createdAt,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateContactMessageStatus(
  id: string,
  status: ContactMessageRecord['status']
): Promise<void> {
  const path = `contactMessages/${id}`;
  try {
    await updateDoc(doc(db, 'contactMessages', id), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteContactMessage(id: string): Promise<void> {
  const path = `contactMessages/${id}`;
  try {
    await deleteDoc(doc(db, 'contactMessages', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function listEventRsvps(): Promise<EventRsvpRecord[]> {
  const path = 'eventRsvps';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        eventId: String(data.eventId || ''),
        eventTitle: String(data.eventTitle || ''),
        eventDate: String(data.eventDate || ''),
        eventTime: String(data.eventTime || ''),
        attendeeName: String(data.attendeeName || ''),
        createdAt: data.createdAt,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function deleteEventRsvp(id: string): Promise<void> {
  const path = `eventRsvps/${id}`;
  try {
    await deleteDoc(doc(db, 'eventRsvps', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Team & Staff Portal Access Management ---

export async function listStaffAccounts(): Promise<StaffAccountRecord[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        email: String(data.email || ''),
        displayName: String(data.displayName || ''),
        role: (data.role as StaffAccountRecord['role']) || 'admin',
        createdAt: data.createdAt,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listStaffAccessRequests(): Promise<StaffAccessRequestRecord[]> {
  const path = 'adminRequests';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid || d.id),
        email: String(data.email || ''),
        displayName: String(data.displayName || ''),
        status: (data.status as StaffAccessRequestRecord['status']) || 'pending',
        createdAt: data.createdAt,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function approveStaffAccessRequest(
  req: StaffAccessRequestRecord
): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'admins', req.uid), {
    email: req.email.trim().slice(0, 160),
    displayName: req.displayName.trim().slice(0, 120),
    role: 'admin',
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'adminRequests', req.id), {
    status: 'approved',
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `admins/${req.uid}`);
  }
}

export async function rejectStaffAccessRequest(id: string): Promise<void> {
  const path = `adminRequests/${id}`;
  try {
    await updateDoc(doc(db, 'adminRequests', id), { status: 'rejected' });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function addStaffAccountByUid(input: {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'owner';
}): Promise<void> {
  const uid = input.uid.trim().slice(0, 128);
  const email = input.email.trim().slice(0, 160);
  const displayName = input.displayName.trim().slice(0, 120);
  if (!uid) throw new Error('Firebase User UID is required.');
  if (!email.includes('@')) throw new Error('Valid email is required.');
  if (!displayName) throw new Error('Display name is required.');

  const path = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      email,
      displayName,
      role: input.role,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeStaffAccount(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updateStaffProfileName(displayName: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('You must be signed in.');
  const cleanName = displayName.trim().slice(0, 120);
  if (!cleanName) throw new Error('Display name cannot be empty.');
  await updateProfile(currentUser, { displayName: cleanName });
  const accountRef = doc(db, 'admins', currentUser.uid);
  try {
    const snap = await getDoc(accountRef);
    if (snap.exists()) {
      await updateDoc(accountRef, { displayName: cleanName });
    }
  } catch (err) {
    console.warn('Could not update staff profile name in Firestore:', err);
  }
}

// --- Staff & Waiters Roster CRUD ---

export async function listStaffMembers(): Promise<StaffMemberRecord[]> {
  const path = 'staffMembers';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        role: (data.role as StaffRole) || 'waiter',
        phone: String(data.phone || ''),
        email: String(data.email || ''),
        shift: String(data.shift || ''),
        isActive: data.isActive !== false,
        createdBy: String(data.createdBy || ''),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listCafeTables(): Promise<CafeTableRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'cafeTables'), orderBy('createdAt', 'desc'), limit(200)));
    return snap.docs.map((item) => {
      const data = item.data();
      return {
        id: item.id,
        name: String(data.name || ''),
        capacity: Math.max(1, Number(data.capacity) || 1),
        status: data.status === 'occupied' ? 'occupied' : 'open',
        isActive: data.isActive !== false,
        createdBy: String(data.createdBy || ''),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'cafeTables');
  }
}

export async function createCafeTable(input: { name: string; capacity: number }): Promise<void> {
  const uid = auth.currentUser?.uid;
  const name = input.name.trim().slice(0, 60);
  const capacity = Math.round(Number(input.capacity));
  if (!uid) throw new Error('You must be signed in.');
  if (!name || !Number.isInteger(capacity) || capacity < 1 || capacity > 60) throw new Error('Enter a table name and a capacity from 1 to 60.');
  const id = makeDocId('table', name);
  try {
    await setDoc(doc(db, 'cafeTables', id), {
      name,
      capacity,
      status: 'open',
      isActive: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `cafeTables/${id}`);
  }
}

export async function setCafeTableStatus(id: string, status: CafeTableRecord['status']): Promise<void> {
  try {
    await updateDoc(doc(db, 'cafeTables', id), { status, updatedAt: serverTimestamp() });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `cafeTables/${id}`);
  }
}

export async function deleteCafeTable(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'cafeTables', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `cafeTables/${id}`);
  }
}

export async function createStaffMember(input: {
  name: string;
  role: StaffRole;
  phone: string;
  email: string;
  shift: string;
  isActive: boolean;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in.');
  const name = input.name.trim().slice(0, 120);
  if (!name) throw new Error('Staff member name is required.');

  const id = makeDocId('staff', name);
  const path = `staffMembers/${id}`;
  try {
    await setDoc(doc(db, 'staffMembers', id), {
      name,
      role: input.role,
      phone: input.phone.trim().slice(0, 40),
      email: input.email.trim().slice(0, 160),
      shift: input.shift.trim().slice(0, 60),
      isActive: Boolean(input.isActive),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateStaffMember(
  id: string,
  input: Omit<StaffMemberRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const name = input.name.trim().slice(0, 120);
  if (!name) throw new Error('Staff member name is required.');
  const path = `staffMembers/${id}`;
  try {
    await updateDoc(doc(db, 'staffMembers', id), {
      name,
      role: input.role,
      phone: input.phone.trim().slice(0, 40),
      email: input.email.trim().slice(0, 160),
      shift: input.shift.trim().slice(0, 60),
      isActive: Boolean(input.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteStaffMember(id: string): Promise<void> {
  const path = `staffMembers/${id}`;
  try {
    await deleteDoc(doc(db, 'staffMembers', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
