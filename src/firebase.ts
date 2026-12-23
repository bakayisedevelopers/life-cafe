import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth, type Auth } from 'firebase/auth';
import { getFunctions, httpsCallable, type Functions } from 'firebase/functions';
import { AgentPlatformBackend, getAI, getGenerativeModel, SchemaType, type FunctionDeclaration } from 'firebase/ai';
import {
  addDoc,
  collection,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  where,
  type Firestore,
} from 'firebase/firestore';
import {
  getDownloadURL,
  getStorage,
  listAll,
  ref,
  type FirebaseStorage,
} from 'firebase/storage';
import { CategoryType, CafeMediaItem, CoffeeDrink, OrderBasketItem, MenuItem } from './types';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let storage: FirebaseStorage | null = null;
let functions: Functions | null = null;

if (isFirebaseConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    storage = getStorage(app);
    functions = getFunctions(app, 'us-central1');

    if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
      isSupported()
        .then((supported) => {
          if (supported && app) {
            getAnalytics(app);
          }
        })
        .catch(() => {
          // Analytics is optional; ignore if blocked by browser privacy settings
        });
    }
  } catch (err) {
    console.warn('[AI Studio] Firebase initialization failed — using in-memory fallback:', err);
    app = null;
    db = null;
    auth = null;
    storage = null;
  }
} else {
  console.warn('[AI Studio] Firebase env vars not configured — using in-memory fallback.');
}

export { app, db, auth, storage, functions };

export type CafeOrderCheckout = {
  customerName: string;
  email: string;
  phone: string;
  notes: string;
  fulfillment: 'dine-in' | 'pickup' | 'delivery';
  deliveryAddress?: string;
  arrivalDate: string;
  arrivalTime: string;
  guests: number;
  items: OrderBasketItem[];
};

export async function startCafeOrderCheckout(input: CafeOrderCheckout): Promise<{ authorizationUrl: string; reference: string; orderId: string; queueNumber: string }> {
  if (!functions) throw new Error('Online checkout is not configured yet. Please contact Life Café to place your order.');
  const checkout = httpsCallable<CafeOrderCheckout, { authorizationUrl: string; reference: string; orderId: string; queueNumber: string }>(functions, 'createCafeOrderCheckout');
  const result = await checkout(input);
  return result.data;
}

export async function verifyCafePayment(reference: string): Promise<{ paid: boolean; orderId?: string; queueNumber?: string }> {
  if (!functions) throw new Error('Payment verification is unavailable.');
  const verify = httpsCallable<{ reference: string }, { paid: boolean; orderId?: string; queueNumber?: string }>(functions, 'verifyCafePayment');
  const result = await verify({ reference });
  return result.data;
}

export function retryCafeOrderPayment(orderId: string): Promise<{ authorizationUrl: string; reference: string }> {
  return callCafeFunction<{ orderId: string }, { authorizationUrl: string; reference: string }>('retryCafeOrderPayment', { orderId });
}

async function callCafeFunction<Input, Output>(name: string, input: Input): Promise<Output> {
  if (!functions) throw new Error('Customer accounts are unavailable right now. Please try again later.');
  const callable = httpsCallable<Input, Output>(functions, name);
  return (await callable(input)).data;
}

export type CafeAccountActivity = {
  orders: { id: string; queueNumber: string; items: { name: string; quantity: number }[]; estimatedTotal: number; status: string; paymentStatus: string; arrivalDate: string; arrivalTime: string; fulfillment: string; assignedChefName: string; createdAtMs: number }[];
  bookings: { id: string; collection: string; eventType: string; eventDate: string; eventTime: string; guests: number; status: string; assignedWaiterName: string; createdAtMs: number }[];
};

export function getCafeAccountActivity(): Promise<CafeAccountActivity> {
  return callCafeFunction<Record<string, never>, CafeAccountActivity>('getCafeAccountActivity', {});
}

export function updateCafeCustomerProfile(input: { name: string; phone: string }): Promise<{ saved: boolean }> {
  return callCafeFunction<typeof input, { saved: boolean }>('updateCafeCustomerProfile', input);
}

export function beginCafeGuestOrderClaim(): Promise<{ claimToken: string; expiresInSeconds: number }> {
  return callCafeFunction<Record<string, never>, { claimToken: string; expiresInSeconds: number }>('beginCafeGuestOrderClaim', {});
}

export function claimCafeGuestOrderHistory(claimToken: string): Promise<{ claimedCount: number }> {
  return callCafeFunction<{ claimToken: string }, { claimedCount: number }>('claimCafeGuestOrderHistory', { claimToken });
}

export function completeCafeWhatsAppAccountLink(input: { phone: string; code: string }): Promise<{ linked: boolean; historyCount: number }> {
  return callCafeFunction<typeof input, { linked: boolean; historyCount: number }>('completeCafeWhatsAppAccountLink', input);
}

export async function createCafeTableReservation(input: { name: string; email?: string; phone: string; date: string; time: string; guests: number; notes: string }): Promise<{ bookingId: string; assignedWaiterName: string }> {
  if (!functions) throw new Error('Table reservations are not available right now. Please contact Life Café.');
  const reserve = httpsCallable<typeof input, { bookingId: string; assignedWaiterName: string }>(functions, 'createCafeTableReservation');
  const result = await reserve(input);
  return result.data;
}

export type CafeAssistantAvailabilityInput = {
  kind: 'table' | 'venue';
  itemId?: string;
  date: string;
  time: string;
  guests: number;
};

export async function checkCafeReelAvailability(input: CafeAssistantAvailabilityInput): Promise<{ available: boolean; message: string; options?: string[] }> {
  return callCafeFunction<CafeAssistantAvailabilityInput, { available: boolean; message: string; options?: string[] }>('checkCafeReelAvailability', input);
}

export async function askCafeAssistant(input: {
  question: string;
  item: { title: string; category: string; description: string; price?: number; priceUnit?: string; choices?: { label: string; priceDelta?: number }[] };
  history: { role: 'user' | 'model'; text: string }[];
}): Promise<string> {
  if (!app) throw new Error('The Life Café assistant is unavailable right now.');
  const ai = getAI(app, { backend: new AgentPlatformBackend('us-central1') });
  const availabilityTool: FunctionDeclaration = {
    name: 'checkCafeAvailability',
    description: 'Check live table or venue availability for a requested date, time, and guest count. Use this before claiming that a table or venue is available.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        kind: { type: SchemaType.STRING, enum: ['table', 'venue'] },
        itemId: { type: SchemaType.STRING, description: 'Optional selected venue catalogue item id.' },
        date: { type: SchemaType.STRING, description: 'Requested date in YYYY-MM-DD format.' },
        time: { type: SchemaType.STRING, description: 'Requested local time in HH:MM 24 hour format.' },
        guests: { type: SchemaType.INTEGER, minimum: 1, maximum: 60 },
      },
      required: ['kind', 'date', 'time', 'guests'],
    },
    functionReference: async (args: Record<string, unknown>) => checkCafeReelAvailability({
      kind: args.kind === 'venue' ? 'venue' : 'table',
      itemId: typeof args.itemId === 'string' ? args.itemId : undefined,
      date: String(args.date || ''),
      time: String(args.time || ''),
      guests: Number(args.guests) || 1,
    }),
  };
  const model = getGenerativeModel(ai, {
    model: 'gemini-3.5-flash-lite',
    systemInstruction: `You are the Life Café customer assistant in Witbank, South Africa. Answer in a warm, concise way using only the selected catalogue item, the supplied policies, and live availability tool results. Never invent allergens, prices, stock, payment status, or availability. Explain that online orders use Paystack card payment. If the guest asks whether a table or venue is available for a date/time, call checkCafeAvailability and report its result. Ask for a date, time, and guest count when those are missing. Selected item context: ${JSON.stringify(input.item)}. Payment policy: online checkout is confirmed after successful Paystack payment. Venue and catering requests need team confirmation.`,
    tools: [{ functionDeclarations: [availabilityTool] }],
  });
  const chat = model.startChat({
    history: input.history.slice(-12).map((message) => ({ role: message.role, parts: [{ type: 'text' as const, text: message.text }] })),
  });
  const result = await chat.sendMessage(input.question.slice(0, 1000));
  return result.response.text().trim() || 'I can help with that. Could you share a little more detail?';
}

// In-memory fallback store when Firebase is not configured
const memoryStore = {
  menuOrders: [] as Record<string, unknown>[],
  cateringOrders: [] as Record<string, unknown>[],
  functionBookings: [] as Record<string, unknown>[],
  eventRsvps: [] as Record<string, unknown>[],
  contactMessages: [] as Record<string, unknown>[],
  reelComments: new Map<string, ReelCommentRecord[]>(),
};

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
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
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
  if (!db) return;
  const path = 'test/connection';
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
    // Non-fatal on startup; surfaced if Firestore is unreachable
    console.warn('Firestore connection check:', path, error);
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export async function submitFunctionBooking(input: {
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  eventType: string;
  notes: string;
  selectedPlatters: string[];
}): Promise<string> {
  const name = input.name.trim().slice(0, 120);
  const email = input.email.trim().slice(0, 160);
  const phone = input.phone.trim().slice(0, 40);
  const eventDate = input.date.trim().slice(0, 30);
  const eventTime = (input.time || '10:00').trim().slice(0, 20);
  const guests = Math.min(60, Math.max(2, Math.round(Number(input.guests) || 10)));
  const eventType = input.eventType.trim().slice(0, 80);
  const notes = input.notes.trim().slice(0, 1500);
  const selectedPlatters = input.selectedPlatters
    .slice(0, 20)
    .map((p) => String(p).trim().slice(0, 100))
    .filter(Boolean);

  if (!name) throw new Error('Please enter your full name.');
  if (!EMAIL_PATTERN.test(email)) throw new Error('Please enter a valid email address.');
  if (phone.length < 5) throw new Error('Please enter a valid phone or WhatsApp number.');
  if (eventDate.length < 4) throw new Error('Please select a requested date.');

  const path = eventType.startsWith('Catering:') ? 'cateringOrders' : 'functionBookings';

  if (!db) {
    const id = `local-booking-${Date.now()}`;
    const record = {
      id,
      name,
      email,
      phone,
      eventDate,
      eventTime,
      guests,
      eventType,
      notes,
      selectedPlatters,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    if (path === 'cateringOrders') memoryStore.cateringOrders.push(record);
    else memoryStore.functionBookings.push(record);
    return id;
  }

  try {
    if (!functions) throw new Error('Booking requests are not available right now. Please try again later.');
    const createRequest = httpsCallable<{ name: string; email: string; phone: string; eventDate: string; eventTime: string; guests: number; eventType: string; notes: string; selectedPlatters: string[] }, { requestId: string }>(functions, 'createCafeServiceRequest');
    const result = await createRequest({ name, email, phone, eventDate, eventTime, guests, eventType, notes, selectedPlatters });
    return result.data.requestId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitEventRsvp(input: {
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  attendeeName: string;
}): Promise<string> {
  const rawEventId = input.eventId.trim().slice(0, 100);
  const eventId = ID_PATTERN.test(rawEventId)
    ? rawEventId
    : rawEventId.replace(/[^a-zA-Z0-9_-]/g, '-');
  const eventTitle = input.eventTitle.trim().slice(0, 150);
  const eventDate = input.eventDate.trim().slice(0, 80);
  const eventTime = input.eventTime.trim().slice(0, 80);
  const attendeeName = input.attendeeName.trim().slice(0, 120);

  if (!attendeeName) throw new Error('Please enter your name.');
  if (!eventId) throw new Error('Invalid event selection.');

  const path = 'eventRsvps';

  if (!db) {
    const id = `local-rsvp-${Date.now()}`;
    memoryStore.eventRsvps.push({
      id,
      eventId,
      eventTitle,
      eventDate,
      eventTime,
      attendeeName,
      createdAt: new Date().toISOString(),
    });
    return id;
  }

  try {
    const docRef = await addDoc(collection(db, path), {
      eventId,
      eventTitle,
      eventDate,
      eventTime,
      attendeeName,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<string> {
  const name = input.name.trim().slice(0, 120);
  const email = input.email.trim().slice(0, 160);
  const subject = input.subject.trim().slice(0, 120);
  const message = input.message.trim().slice(0, 3000);

  if (!name) throw new Error('Please enter your name.');
  if (!EMAIL_PATTERN.test(email)) throw new Error('Please enter a valid email address.');
  if (!message) throw new Error('Please enter a message.');

  const path = 'contactMessages';

  if (!db) {
    const id = `local-contact-${Date.now()}`;
    memoryStore.contactMessages.push({
      id,
      name,
      email,
      subject,
      message,
      status: 'unread',
      createdAt: new Date().toISOString(),
    });
    return id;
  }

  try {
    const docRef = await addDoc(collection(db, path), {
      name,
      email,
      subject,
      message,
      status: 'unread',
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface ReelCommentRecord {
  id: string;
  reelId: string;
  author: string;
  text: string;
  timeLabel: string;
}

function formatRelativeTime(ms: number): string {
  if (!ms) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return `${Math.floor(diffDay / 7)}w ago`;
}

export async function loadReelComments(reelId: string): Promise<ReelCommentRecord[]> {
  const cleanReelId = ID_PATTERN.test(reelId.trim())
    ? reelId.trim().slice(0, 100)
    : reelId.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  if (!cleanReelId) return [];

  if (!db) {
    return memoryStore.reelComments.get(cleanReelId) || [];
  }

  const path = 'reelComments';
  try {
    const q = query(
      collection(db, path),
      where('reelId', '==', cleanReelId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .sort((a, b) => getMillis(b.data().createdAt) - getMillis(a.data().createdAt))
      .slice(0, 25)
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          reelId: String(data.reelId || cleanReelId),
          author: String(data.author || 'Guest'),
          text: String(data.text || ''),
          timeLabel: formatRelativeTime(getMillis(data.createdAt)),
        };
      });
  } catch (error) {
    console.warn('Could not load reel comments:', error);
    return [];
  }
}

export async function submitReelComment(input: {
  reelId: string;
  author: string;
  text: string;
}): Promise<string> {
  const cleanReelId = ID_PATTERN.test(input.reelId.trim())
    ? input.reelId.trim().slice(0, 100)
    : input.reelId.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  const author = input.author.trim().slice(0, 80);
  const text = input.text.trim().slice(0, 500);

  if (!cleanReelId) throw new Error('Invalid reel item.');
  if (!author) throw new Error('Please enter your name.');
  if (!text) throw new Error('Please write a comment.');

  if (!db) {
    const id = `local-comment-${Date.now()}`;
    const existing = memoryStore.reelComments.get(cleanReelId) || [];
    memoryStore.reelComments.set(cleanReelId, [
      { id, reelId: cleanReelId, author, text, timeLabel: 'Just now' },
      ...existing,
    ]);
    return id;
  }

  const path = 'reelComments';
  try {
    const docRef = await addDoc(collection(db, path), {
      reelId: cleanReelId,
      author,
      text,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface LiveServiceCatalogue {
  id: string;
  title: string;
  serviceType: 'catering' | 'venue' | 'coffee_bar' | 'events';
  price: number;
  priceUnit: string;
  serves: string;
  description: string;
  imageUrl: string;
  mediaItems: CafeMediaItem[];
  highlights: string[];
}

function getMillis(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis?: unknown }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function normalizeCafeMediaItems(value: unknown): CafeMediaItem[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 12).flatMap((entry): CafeMediaItem[] => {
    if (!entry || typeof entry !== 'object') return [];
    const candidate = entry as { url?: unknown; type?: unknown };
    if (typeof candidate.url !== 'string' || !candidate.url.trim()) return [];
    return [{ url: candidate.url.trim(), type: candidate.type === 'video' ? 'video' : 'image' }];
  });
}

function isStorageUrl(url?: string): boolean {
  return Boolean(url && url.includes('firebasestorage.googleapis.com'));
}

function deduplicateByTitle<T extends { id: string }>(
  items: T[],
  getTitle: (item: T) => string,
  getImage: (item: T) => string | undefined
): T[] {
  const byTitle = new Map<string, T>();
  for (const item of items) {
    const key = getTitle(item)
      .trim()
      .toLowerCase()
      .replace(/\s+venue\s+hire$/, '');
    if (!key) continue;
    const existing = byTitle.get(key);
    if (!existing) {
      byTitle.set(key, item);
      continue;
    }
    const itemIsBetter =
      (isStorageUrl(getImage(item)) && !isStorageUrl(getImage(existing))) ||
      (!item.id.startsWith('starter-') && existing.id.startsWith('starter-'));
    if (itemIsBetter) {
      byTitle.set(key, item);
    }
  }
  return Array.from(byTitle.values());
}

export interface StorageMediaFile {
  name: string;
  url: string;
}

export interface LiveStorageMedia {
  videos: StorageMediaFile[];
  images: StorageMediaFile[];
}

let cachedStorageMediaPromise: Promise<LiveStorageMedia> | null = null;

async function listStoragePrefix(prefix: string): Promise<StorageMediaFile[]> {
  if (!storage) return [];
  try {
    const listRes = await listAll(ref(storage, prefix));
    const settled = await Promise.allSettled(
      listRes.items.map(async (itemRef) => ({
        name: itemRef.name,
        url: await getDownloadURL(itemRef),
      }))
    );
    return settled
      .filter((r): r is PromiseFulfilledResult<StorageMediaFile> => r.status === 'fulfilled')
      .map((r) => r.value);
  } catch (err) {
    console.warn(`Could not list Firebase Storage folder "${prefix}":`, err);
    return [];
  }
}

export async function fetchLiveStorageMedia(): Promise<LiveStorageMedia> {
  if (!storage) return { videos: [], images: [] };
  if (!cachedStorageMediaPromise) {
    cachedStorageMediaPromise = Promise.all([
      listStoragePrefix('cafe-media/videos'),
      listStoragePrefix('cafe-media/images'),
    ]).then(([videos, images]) => ({ videos, images }));
  }
  return cachedStorageMediaPromise;
}

export async function fetchLiveMenuItems(): Promise<MenuItem[]> {
  if (!db) return [];
  try {
    const q = query(
      collection(db, 'menuItems'),
      where('isAvailable', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs
      .sort((a, b) => getMillis(b.data().createdAt) - getMillis(a.data().createdAt))
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          category: (data.category as CategoryType) || 'breakfast',
          price: Number(data.price) || 0,
          description: String(data.description || ''),
          image: data.imageUrl ? String(data.imageUrl) : undefined,
          mediaItems: normalizeCafeMediaItems(data.mediaItems),
          isPopular: Boolean(data.isPopular),
          isSignature: Boolean(data.isSignature),
          isVegetarian: Boolean(data.isVegetarian),
          isSpicy: Boolean(data.isSpicy),
          tags: Array.isArray(data.tags) ? data.tags.map(String) : undefined,
          options: Array.isArray(data.options) && data.options.length > 0
            ? data.options.map(String)
            : undefined,
          sizes: Array.isArray(data.sizes) ? data.sizes.filter((size: any) => size && typeof size.label === 'string').map((size: any) => ({ label: String(size.label), priceDelta: Number(size.priceDelta) || 0, description: String(size.description || ''), imageUrl: String(size.imageUrl || '') })) : [],
          stockQuantity: typeof data.stockQuantity === 'number' ? Math.max(0, data.stockQuantity - (Number(data.reservedQuantity) || 0)) : null,
          choiceGroups: Array.isArray(data.choiceGroups) ? data.choiceGroups.filter((group: any) => group && typeof group.name === 'string').map((group: any) => ({ name: String(group.name), minSelections: Number(group.minSelections) || 0, maxSelections: Math.max(1, Number(group.maxSelections) || 1), options: Array.isArray(group.options) ? group.options.filter((option: any) => option && typeof option.label === 'string').map((option: any) => ({ label: String(option.label), priceDelta: Number(option.priceDelta) || 0 })) : [] })) : [],
        };
      });
    return deduplicateByTitle(
      items,
      (i) => i.name,
      (i) => i.image
    );
  } catch (err) {
    console.warn('Could not load live menuItems:', err);
    return [];
  }
}

export async function fetchLiveCoffeeDrinks(): Promise<CoffeeDrink[]> {
  if (!db) return [];
  try {
    const q = query(
      collection(db, 'coffeeDrinks'),
      where('isAvailable', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    const drinks = snap.docs
      .sort((a, b) => getMillis(b.data().createdAt) - getMillis(a.data().createdAt))
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          price: Number(data.price) || 0,
          description: String(data.description || ''),
          image: data.imageUrl ? String(data.imageUrl) : undefined,
          mediaItems: normalizeCafeMediaItems(data.mediaItems),
          caffeineLevel: (data.caffeineLevel as CoffeeDrink['caffeineLevel']) || 'medium',
          temp: (data.temp as CoffeeDrink['temp']) || 'hot',
          isSignature: Boolean(data.isSignature),
          flavorNotes: Array.isArray(data.flavorNotes) ? data.flavorNotes.map(String) : [],
          sizes: Array.isArray(data.sizes) ? data.sizes.filter((size: any) => size && typeof size.label === 'string').map((size: any) => ({ label: String(size.label), priceDelta: Number(size.priceDelta) || 0, description: String(size.description || ''), imageUrl: String(size.imageUrl || '') })) : [],
          stockQuantity: typeof data.stockQuantity === 'number' ? Math.max(0, data.stockQuantity - (Number(data.reservedQuantity) || 0)) : null,
          choiceGroups: Array.isArray(data.choiceGroups) ? data.choiceGroups.filter((group: any) => group && typeof group.name === 'string').map((group: any) => ({ name: String(group.name), minSelections: Number(group.minSelections) || 0, maxSelections: Math.max(1, Number(group.maxSelections) || 1), options: Array.isArray(group.options) ? group.options.filter((option: any) => option && typeof option.label === 'string').map((option: any) => ({ label: String(option.label), priceDelta: Number(option.priceDelta) || 0 })) : [] })) : [],
        };
      });
    return deduplicateByTitle(
      drinks,
      (d) => d.name,
      (d) => d.image
    );
  } catch (err) {
    console.warn('Could not load live coffeeDrinks:', err);
    return [];
  }
}

export async function fetchLiveServiceCatalogues(): Promise<LiveServiceCatalogue[]> {
  if (!db) return [];
  try {
    const q = query(
      collection(db, 'serviceCatalogues'),
      where('isActive', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    const services = snap.docs
      .sort((a, b) => getMillis(b.data().createdAt) - getMillis(a.data().createdAt))
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          serviceType: (data.serviceType as LiveServiceCatalogue['serviceType']) || 'catering',
          price: Number(data.price) || 0,
          priceUnit: String(data.priceUnit || ''),
          serves: String(data.serves || ''),
          description: String(data.description || ''),
          imageUrl: String(data.imageUrl || ''),
          mediaItems: normalizeCafeMediaItems(data.mediaItems),
          highlights: Array.isArray(data.highlights) ? data.highlights.map(String) : [],
        };
      });
    return deduplicateByTitle(
      services,
      (s) => s.title,
      (s) => s.imageUrl
    );
  } catch (err) {
    console.warn('Could not load live serviceCatalogues:', err);
    return [];
  }
}

