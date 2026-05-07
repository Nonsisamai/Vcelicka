// ============================================================
// VČELIČKA – Firebase Service
// Autentifikácia, databáza, real-time chat
// ============================================================

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  GeoPoint
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import {
  getDatabase,
  ref,
  push,
  onValue,
  off,
  set,
  serverTimestamp as rtdbTimestamp
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';

// ---- INIT ----
const app      = initializeApp(window.FIREBASE_CONFIG);
const auth     = getAuth(app);
const db       = getFirestore(app);
const rtdb     = getDatabase(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account', hd: '' });

// ============================================================
// AUTH
// ============================================================
export async function loginWithGoogle() {
  const result = await signInWithPopup(auth, provider);
  const user   = result.user;
  await _ensureUserProfile(user);
  return user;
}

export async function logout() {
  await signOut(auth);
}

export function onAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

export function currentUser() {
  return auth.currentUser;
}

async function _ensureUserProfile(user) {
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      uid:         user.uid,
      name:        user.displayName || 'Používateľ',
      email:       user.email,
      photo:       user.photoURL || null,
      role:        null,         // 'customer' | 'provider' | 'both'
      city:        null,
      rating:      0,
      ratingCount: 0,
      createdAt:   serverTimestamp(),
      successRate: 100,
    });
  }
}

export async function updateUserProfile(uid, data) {
  await updateDoc(doc(db, 'users', uid), data);
}

export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

// ============================================================
// SERVICES (ponuky)
// ============================================================
export async function createService(data) {
  const user = currentUser();
  const docRef = await addDoc(collection(db, 'services'), {
    ...data,
    providerId:   user.uid,
    providerName: user.displayName,
    providerPhoto: user.photoURL,
    rating:       0,
    ratingCount:  0,
    bookingCount: 0,
    active:       true,
    createdAt:    serverTimestamp(),
    location:     data.location || null, // GeoPoint
  });
  return docRef.id;
}

export async function getServicesByCategory(category, limitN = 20) {
  const q = query(
    collection(db, 'services'),
    where('category', '==', category),
    where('active', '==', true),
    orderBy('rating', 'desc'),
    limit(limitN)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getAllServices(limitN = 40) {
  const q = query(
    collection(db, 'services'),
    where('active', '==', true),
    orderBy('createdAt', 'desc'),
    limit(limitN)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getServiceById(id) {
  const snap = await getDoc(doc(db, 'services', id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function getMyServices(uid) {
  const q = query(
    collection(db, 'services'),
    where('providerId', '==', uid),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function updateService(id, data) {
  await updateDoc(doc(db, 'services', id), data);
}

export async function deleteService(id) {
  await updateDoc(doc(db, 'services', id), { active: false });
}

// ============================================================
// BOOKINGS (rezervácie)
// ============================================================
export async function createBooking(data) {
  const user = currentUser();
  const docRef = await addDoc(collection(db, 'bookings'), {
    ...data,
    customerId:    user.uid,
    customerName:  user.displayName,
    customerPhoto: user.photoURL,
    status:        'pending',    // pending | confirmed | completed | cancelled | disputed
    depositPaid:   false,
    depositAmount: data.depositAmount || 0,
    platformFee:   1,
    createdAt:     serverTimestamp(),
  });
  return docRef.id;
}

export async function getMyBookings(uid) {
  const q = query(
    collection(db, 'bookings'),
    where('customerId', '==', uid),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getProviderBookings(uid) {
  const q = query(
    collection(db, 'bookings'),
    where('providerId', '==', uid),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function updateBookingStatus(bookingId, status) {
  await updateDoc(doc(db, 'bookings', bookingId), {
    status,
    updatedAt: serverTimestamp()
  });
}

export async function confirmBookingComplete(bookingId, providerId, rating, comment) {
  const batch = [];
  await updateDoc(doc(db, 'bookings', bookingId), {
    status:        'completed',
    providerRating: rating,
    providerComment: comment,
    completedAt:   serverTimestamp()
  });
  // Update provider stats
  const userSnap = await getDoc(doc(db, 'users', providerId));
  if (userSnap.exists()) {
    const u = userSnap.data();
    const newCount  = (u.ratingCount || 0) + 1;
    const newRating = ((u.rating || 0) * (newCount - 1) + rating) / newCount;
    await updateDoc(doc(db, 'users', providerId), {
      rating:      Math.round(newRating * 10) / 10,
      ratingCount: newCount,
    });
  }
}

// ============================================================
// CHAT (Real-time Database)
// ============================================================
export function getChatId(uid1, uid2) {
  return [uid1, uid2].sort().join('_');
}

export function sendMessage(chatId, text) {
  const user = currentUser();
  const msgRef = ref(rtdb, `chats/${chatId}/messages`);
  return push(msgRef, {
    text,
    senderId:   user.uid,
    senderName: user.displayName,
    senderPhoto: user.photoURL,
    timestamp:  Date.now(),
  });
}

export function listenMessages(chatId, callback) {
  const msgRef = ref(rtdb, `chats/${chatId}/messages`);
  onValue(msgRef, snap => {
    const msgs = [];
    snap.forEach(child => {
      msgs.push({ id: child.key, ...child.val() });
    });
    callback(msgs);
  });
  return () => off(msgRef);
}

export async function getMyChats(uid) {
  const q = query(
    collection(db, 'chatMeta'),
    where('participants', 'array-contains', uid),
    orderBy('lastMessageAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function ensureChatMeta(chatId, uid1, uid2, serviceTitle) {
  const ref_ = doc(db, 'chatMeta', chatId);
  const snap = await getDoc(ref_);
  if (!snap.exists()) {
    await setDoc(ref_, {
      participants:    [uid1, uid2],
      serviceTitle:    serviceTitle || '',
      lastMessage:     '',
      lastMessageAt:   serverTimestamp(),
      unread:          { [uid1]: 0, [uid2]: 0 }
    });
  }
}

export async function updateChatMeta(chatId, text, senderId) {
  const ref_ = doc(db, 'chatMeta', chatId);
  const snap = await getDoc(ref_);
  if (snap.exists()) {
    const data = snap.data();
    const other = data.participants.find(p => p !== senderId);
    await updateDoc(ref_, {
      lastMessage:   text.substring(0, 60),
      lastMessageAt: serverTimestamp(),
    });
  }
}

// ============================================================
// REVIEWS
// ============================================================
export async function addReview(targetId, bookingId, rating, comment) {
  const user = currentUser();
  await addDoc(collection(db, 'reviews'), {
    targetId,
    bookingId,
    reviewerId:   user.uid,
    reviewerName: user.displayName,
    reviewerPhoto: user.photoURL,
    rating,
    comment,
    createdAt:    serverTimestamp(),
  });
}

export async function getReviewsFor(targetId) {
  const q = query(
    collection(db, 'reviews'),
    where('targetId', '==', targetId),
    orderBy('createdAt', 'desc'),
    limit(10)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ============================================================
// STATS (dashboard)
// ============================================================
export async function getProviderStats(uid) {
  const bookings = await getProviderBookings(uid);
  const completed = bookings.filter(b => b.status === 'completed');
  const totalEarned = completed.reduce((sum, b) => sum + (b.price || 0), 0);
  const avgRating = completed.length
    ? completed.reduce((sum, b) => sum + (b.providerRating || 0), 0) / completed.length
    : 0;
  return {
    total:       bookings.length,
    completed:   completed.length,
    pending:     bookings.filter(b => b.status === 'pending').length,
    totalEarned,
    avgRating:   Math.round(avgRating * 10) / 10,
    successRate: bookings.length ? Math.round((completed.length / bookings.length) * 100) : 100,
  };
}

export { serverTimestamp, GeoPoint };
