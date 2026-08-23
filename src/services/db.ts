import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from '../firebase';
import { Promoter, Post, SalaryPayment, UserProfile, AgencySettings } from '../types';

const PROMOTERS_COLLECTION = 'promoters';
const POSTS_COLLECTION = 'posts';
const PAYMENTS_COLLECTION = 'salaryPayments';
const USERS_COLLECTION = 'users';
const SETTINGS_COLLECTION = 'settings';

export const defaultSettings: AgencySettings = {
  agencyName: 'FW Marketing Agency',
  tagline: 'Promoter Management & Influencer Campaign Ledger',
  currencySymbol: '₹',
  currencyCode: 'INR',
  contactEmail: 'admin@fwmarketing.com',
  contactPhone: '+91 98765 43210',
  address: 'Mumbai, India',
  theme: 'light',
};

// --- PROMOTERS ---
export function subscribeToPromoters(callback: (promoters: Promoter[]) => void, onError?: (err: any) => void) {
  try {
    const q = query(collection(db, PROMOTERS_COLLECTION), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const promoters: Promoter[] = snapshot.docs.map((docSnap) => ({
          ...docSnap.data(),
          promoterId: docSnap.id,
        } as Promoter));
        callback(promoters);
      },
      (error) => {
        console.warn('Firestore Promoters subscription fallback:', error);
        if (onError) onError(error);
      }
    );
  } catch (err) {
    console.error('Error in subscribeToPromoters:', err);
    if (onError) onError(err);
    return () => {};
  }
}

export async function addPromoter(promoterData: Omit<Promoter, 'promoterId' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const newRef = doc(collection(db, PROMOTERS_COLLECTION));
  const promoterId = newRef.id;
  const now = new Date().toISOString();

  const promoter: Promoter = {
    ...promoterData,
    promoterId,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(newRef, promoter);
  return promoterId;
}

export async function updatePromoter(promoterId: string, updates: Partial<Promoter>): Promise<void> {
  const docRef = doc(db, PROMOTERS_COLLECTION, promoterId);
  await updateDoc(docRef, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

export async function deletePromoter(promoterId: string): Promise<void> {
  const docRef = doc(db, PROMOTERS_COLLECTION, promoterId);
  await deleteDoc(docRef);

  // Also clean up associated posts and payments
  try {
    const postsQuery = query(collection(db, POSTS_COLLECTION));
    const postsSnap = await getDocs(postsQuery);
    const batch = writeBatch(db);
    
    postsSnap.docs.forEach((docSnap) => {
      if (docSnap.data().promoterId === promoterId) {
        batch.delete(docSnap.ref);
      }
    });

    const paymentsSnap = await getDocs(collection(db, PAYMENTS_COLLECTION));
    paymentsSnap.docs.forEach((docSnap) => {
      if (docSnap.data().promoterId === promoterId) {
        batch.delete(docSnap.ref);
      }
    });

    await batch.commit();
  } catch (e) {
    console.warn('Cascade delete warning:', e);
  }
}

// --- POSTS ---
export function subscribeToPosts(callback: (posts: Post[]) => void, onError?: (err: any) => void) {
  try {
    const q = query(collection(db, POSTS_COLLECTION), orderBy('postDate', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const posts: Post[] = snapshot.docs.map((docSnap) => ({
          ...docSnap.data(),
          postId: docSnap.id,
        } as Post));
        callback(posts);
      },
      (error) => {
        console.warn('Firestore Posts subscription error:', error);
        if (onError) onError(error);
      }
    );
  } catch (err) {
    console.error('Error in subscribeToPosts:', err);
    if (onError) onError(err);
    return () => {};
  }
}

export async function addPost(postData: Omit<Post, 'postId' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const newRef = doc(collection(db, POSTS_COLLECTION));
  const postId = newRef.id;
  const now = new Date().toISOString();

  const post: Post = {
    ...postData,
    postId,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(newRef, post);
  return postId;
}

export async function updatePost(postId: string, updates: Partial<Post>): Promise<void> {
  const docRef = doc(db, POSTS_COLLECTION, postId);
  await updateDoc(docRef, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

export async function deletePost(postId: string): Promise<void> {
  const docRef = doc(db, POSTS_COLLECTION, postId);
  await deleteDoc(docRef);
}

// --- SALARY PAYMENTS ---
export function subscribeToPayments(callback: (payments: SalaryPayment[]) => void, onError?: (err: any) => void) {
  try {
    const q = query(collection(db, PAYMENTS_COLLECTION), orderBy('paymentDate', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const payments: SalaryPayment[] = snapshot.docs.map((docSnap) => ({
          ...docSnap.data(),
          paymentId: docSnap.id,
        } as SalaryPayment));
        callback(payments);
      },
      (error) => {
        console.warn('Firestore Payments subscription error:', error);
        if (onError) onError(error);
      }
    );
  } catch (err) {
    console.error('Error in subscribeToPayments:', err);
    if (onError) onError(err);
    return () => {};
  }
}

export async function addSalaryPayment(paymentData: Omit<SalaryPayment, 'paymentId' | 'createdAt'>): Promise<string> {
  const numAmount = Number(paymentData.amount);
  if (isNaN(numAmount) || numAmount <= 0) {
    throw new Error('Payment amount must be greater than 0');
  }

  const cleanAmount = Math.floor(numAmount);
  const newRef = doc(collection(db, PAYMENTS_COLLECTION));
  const paymentId = newRef.id;
  const now = new Date().toISOString();

  const payment: SalaryPayment = {
    ...paymentData,
    amount: cleanAmount,
    paymentId,
    createdAt: now,
  };

  await setDoc(newRef, payment);
  return paymentId;
}

export async function updateSalaryPayment(paymentId: string, updates: Partial<SalaryPayment>): Promise<void> {
  const docRef = doc(db, PAYMENTS_COLLECTION, paymentId);
  const sanitizedUpdates = { ...updates };
  if (updates.amount !== undefined) {
    const numAmount = Number(updates.amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      throw new Error('Payment amount must be greater than 0');
    }
    sanitizedUpdates.amount = Math.floor(numAmount);
  }

  await updateDoc(docRef, {
    ...sanitizedUpdates,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteSalaryPayment(paymentId: string): Promise<void> {
  const docRef = doc(db, PAYMENTS_COLLECTION, paymentId);
  await deleteDoc(docRef);
}

// --- USERS & ROLES ---
export function subscribeToUsers(callback: (users: UserProfile[]) => void) {
  try {
    const q = query(collection(db, USERS_COLLECTION));
    return onSnapshot(q, (snapshot) => {
      const users: UserProfile[] = snapshot.docs.map((docSnap) => ({
        ...docSnap.data(),
        userId: docSnap.id,
      } as UserProfile));
      callback(users);
    });
  } catch (err) {
    console.error('Error in subscribeToUsers:', err);
    return () => {};
  }
}

export async function saveUserProfile(user: UserProfile): Promise<void> {
  const docRef = doc(db, USERS_COLLECTION, user.userId);
  await setDoc(docRef, user, { merge: true });
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const docRef = doc(db, USERS_COLLECTION, userId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    return null;
  } catch (err) {
    console.error('Error getting user profile:', err);
    return null;
  }
}

// --- SETTINGS ---
export function subscribeToSettings(callback: (settings: AgencySettings) => void) {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, 'general');
    return onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        callback({ ...defaultSettings, ...docSnap.data() } as AgencySettings);
      } else {
        callback(defaultSettings);
      }
    });
  } catch (err) {
    console.error('Error in subscribeToSettings:', err);
    return () => {};
  }
}

export async function updateAgencySettings(settings: Partial<AgencySettings>): Promise<void> {
  const docRef = doc(db, SETTINGS_COLLECTION, 'general');
  await setDoc(docRef, settings, { merge: true });
}

// --- UNIFIED SAVE & DELETE HELPERS ---
export async function savePromoter(data: Partial<Promoter>): Promise<string> {
  if (data.promoterId) {
    await updatePromoter(data.promoterId, data);
    return data.promoterId;
  } else {
    return await addPromoter(data as any);
  }
}

export const deletePromoterDoc = deletePromoter;

export async function savePost(data: Partial<Post>): Promise<string> {
  if (data.postId) {
    await updatePost(data.postId, data);
    return data.postId;
  } else {
    return await addPost(data as any);
  }
}

export const deletePostDoc = deletePost;

export async function saveSalaryPayment(data: Partial<SalaryPayment>): Promise<string> {
  if (data.paymentId) {
    await updateSalaryPayment(data.paymentId, data);
    return data.paymentId;
  } else {
    return await addSalaryPayment(data as any);
  }
}

export const deleteSalaryPaymentDoc = deleteSalaryPayment;

export const seedSampleData = seedInitialSampleData;

export async function clearAllData(): Promise<void> {
  const batch = writeBatch(db);
  const promotersSnap = await getDocs(collection(db, PROMOTERS_COLLECTION));
  promotersSnap.docs.forEach((d) => batch.delete(d.ref));

  const postsSnap = await getDocs(collection(db, POSTS_COLLECTION));
  postsSnap.docs.forEach((d) => batch.delete(d.ref));

  const paymentsSnap = await getDocs(collection(db, PAYMENTS_COLLECTION));
  paymentsSnap.docs.forEach((d) => batch.delete(d.ref));

  await batch.commit();
}

export async function seedInitialSampleData(): Promise<void> {
  const now = new Date();
  const yyyy = now.getFullYear();

  // Create 3 realistic Promoters
  const p1Id = await addPromoter({
    name: 'Aarav Sharma (Crypto & Tech)',
    twitterLink: 'https://twitter.com/aarav_tech',
    telegramLink: 'https://t.me/aarav_crypto_calls',
    twitterFollowers: 145000,
    telegramFollowers: 42000,
    joiningDate: `${yyyy}-05-01`,
    salary: 50000,
    dealStartDate: `${yyyy}-05-01`,
    dealMonths: 6,
    dealEndDate: `${yyyy}-10-31`,
    status: 'active',
    remarks: 'Key influencer for Tier 1 tech announcements & DeFi threads.',
  });

  const p2Id = await addPromoter({
    name: 'Priya Patel (Alpha Influencer)',
    twitterLink: 'https://twitter.com/priya_alpha',
    telegramLink: 'https://t.me/priya_signals_vip',
    twitterFollowers: 280000,
    telegramFollowers: 89000,
    joiningDate: `${yyyy}-06-01`,
    salary: 75000,
    dealStartDate: `${yyyy}-06-01`,
    dealMonths: 4,
    dealEndDate: `${yyyy}-09-30`,
    status: 'active',
    remarks: 'High viral engagement, exceptional retweets on infographics.',
  });

  const p3Id = await addPromoter({
    name: 'Vikram Malhotra (Growth Marketer)',
    twitterLink: 'https://twitter.com/vikram_growth',
    telegramLink: 'https://t.me/vikram_marketing_hub',
    twitterFollowers: 95000,
    telegramFollowers: 21000,
    joiningDate: `${yyyy}-04-15`,
    salary: 35000,
    dealStartDate: `${yyyy}-05-01`,
    dealMonths: 3,
    dealEndDate: `${yyyy}-07-31`,
    status: 'inactive',
    remarks: 'Deal completed on July 31st with high impression metrics.',
  });

  // Posts for Aarav
  await addPost({
    promoterId: p1Id,
    promoterName: 'Aarav Sharma (Crypto & Tech)',
    postDate: `${yyyy}-05-10`,
    platform: 'twitter',
    postLink: 'https://twitter.com/aarav_tech/status/17892348123',
    likes: 1240,
    retweets: 480,
    comments: 115,
    impressions: 48000,
    linkClicks: 3200,
    updateDate: `${yyyy}-05-11`,
    remarks: 'Launch thread breakdown with custom infographics.',
  });

  await addPost({
    promoterId: p1Id,
    promoterName: 'Aarav Sharma (Crypto & Tech)',
    postDate: `${yyyy}-05-24`,
    platform: 'telegram',
    postLink: 'https://t.me/aarav_crypto_calls/4891',
    likes: 450,
    retweets: 0,
    comments: 88,
    impressions: 21000,
    linkClicks: 1840,
    updateDate: `${yyyy}-05-25`,
    remarks: 'Telegram pin broadcast & AMA alert.',
  });

  await addPost({
    promoterId: p1Id,
    promoterName: 'Aarav Sharma (Crypto & Tech)',
    postDate: `${yyyy}-06-08`,
    platform: 'twitter',
    postLink: 'https://twitter.com/aarav_tech/status/17992812391',
    likes: 2100,
    retweets: 890,
    comments: 240,
    impressions: 92000,
    linkClicks: 6400,
    updateDate: `${yyyy}-06-09`,
    remarks: 'Viral video clip with promo link in bio.',
  });

  // Posts for Priya
  await addPost({
    promoterId: p2Id,
    promoterName: 'Priya Patel (Alpha Influencer)',
    postDate: `${yyyy}-06-05`,
    platform: 'twitter',
    postLink: 'https://twitter.com/priya_alpha/status/17981290312',
    likes: 3400,
    retweets: 1250,
    comments: 410,
    impressions: 145000,
    linkClicks: 8900,
    updateDate: `${yyyy}-06-06`,
    remarks: 'Deep-dive analytical thread.',
  });

  await addPost({
    promoterId: p2Id,
    promoterName: 'Priya Patel (Alpha Influencer)',
    postDate: `${yyyy}-06-18`,
    platform: 'twitter',
    postLink: 'https://twitter.com/priya_alpha/status/18012903819',
    likes: 2890,
    retweets: 980,
    comments: 320,
    impressions: 110000,
    linkClicks: 7100,
    updateDate: `${yyyy}-06-19`,
    remarks: 'Market recap banner with call to action.',
  });

  // Payments demonstrating ledger calculation:
  // Aarav Salary is ₹50k/mo. On May 1st paid ₹25k -> May pending ₹25k.
  await addSalaryPayment({
    promoterId: p1Id,
    promoterName: 'Aarav Sharma (Crypto & Tech)',
    paymentDate: `${yyyy}-05-05`,
    amount: 25000,
    paymentMethod: 'bank_transfer',
    referenceId: 'HDFC-TXN-88912',
    remarks: 'May 50% advance salary payment',
  });

  // On June 10 paid ₹50k -> Clears May remaining ₹25k and pays ₹25k towards June!
  await addSalaryPayment({
    promoterId: p1Id,
    promoterName: 'Aarav Sharma (Crypto & Tech)',
    paymentDate: `${yyyy}-06-10`,
    amount: 50000,
    paymentMethod: 'upi',
    referenceId: 'UPI-AXIS-992144',
    remarks: 'June payment + May backlog clearance',
  });

  // Priya salary is ₹75k/mo. Paid ₹75,000 for June.
  await addSalaryPayment({
    promoterId: p2Id,
    promoterName: 'Priya Patel (Alpha Influencer)',
    paymentDate: `${yyyy}-06-02`,
    amount: 75000,
    paymentMethod: 'bank_transfer',
    referenceId: 'ICICI-NFT-55129',
    remarks: 'June full salary on contract execution',
  });
}
