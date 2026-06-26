import {
  doc, getDoc, setDoc, updateDoc, collection,
  query, where, getDocs, onSnapshot, addDoc,
  orderBy, limit, serverTimestamp, deleteDoc, writeBatch
} from 'firebase/firestore';
import { db } from './config';

// ─── USER ───────────────────────────────────────────────
export const getUserByUsername = async (username) => {
  const q = query(collection(db, 'users'), where('username', '==', username));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() };
};

export const getUserById = async (id) => {
  const snap = await getDoc(doc(db, 'users', id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
};

export const listenUser = (id, callback) =>
  onSnapshot(doc(db, 'users', id), snap => {
    if (snap.exists()) callback({ id: snap.id, ...snap.data() });
  });

export const getAllUsers = async () => {
  const snap = await getDocs(collection(db, 'users'));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

export const updateUser = (id, data) => updateDoc(doc(db, 'users', id), data);
export const deleteUser = (id) => deleteDoc(doc(db, 'users', id));

export const createUser = (id, data) => setDoc(doc(db, 'users', id), {
  username: '',
  pin: '',
  balance: 0,
  isAdmin: false,
  isLocked: false,
  vipLevel: 0,
  vipExpiry: null,
  rigLevel: 2,
  createdAt: serverTimestamp(),
  ...data
});

// ─── TRANSACTIONS ────────────────────────────────────────
export const addTransaction = (data) => addDoc(collection(db, 'transactions'), {
  ...data,
  createdAt: serverTimestamp()
});

export const listenTransactions = (userId, callback) => {
  const q = query(
    collection(db, 'transactions'),
    where('participants', 'array-contains', userId),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
};

export const transferMoney = async (senderId, receiverId, amount, note) => {
  const batch = writeBatch(db);
  const senderRef = doc(db, 'users', senderId);
  const receiverRef = doc(db, 'users', receiverId);

  const [senderSnap, receiverSnap] = await Promise.all([
    getDoc(senderRef), getDoc(receiverRef)
  ]);

  if (!senderSnap.exists() || !receiverSnap.exists()) throw new Error('Người dùng không tồn tại');

  const senderBalance = senderSnap.data().balance;
  if (senderBalance < amount) throw new Error('Số dư không đủ');

  batch.update(senderRef, { balance: senderBalance - amount });
  batch.update(receiverRef, { balance: receiverSnap.data().balance + amount });

  await batch.commit();

  await addTransaction({
    type: 'transfer',
    senderId,
    senderName: senderSnap.data().username,
    receiverId,
    receiverName: receiverSnap.data().username,
    amount,
    note: note || '',
    participants: [senderId, receiverId]
  });
};

// ─── FEATURE TOGGLES ─────────────────────────────────────
export const listenFeatureToggles = (callback) =>
  onSnapshot(doc(db, 'system', 'featureToggles'), snap => {
    if (snap.exists()) callback(snap.data());
  });

export const updateFeatureToggle = (key, value) =>
  updateDoc(doc(db, 'system', 'featureToggles'), { [key]: value });

// ─── ADS ─────────────────────────────────────────────────
export const listenAds = (callback) =>
  onSnapshot(doc(db, 'system', 'ads'), snap => {
    if (snap.exists()) callback(snap.data());
  });

export const updateAds = (data) =>
  updateDoc(doc(db, 'system', 'ads'), data);

// ─── BAU CUA ROOMS ───────────────────────────────────────
export const createRoom = async (hostId, hostName, hasPassword, password) => {
  const roomCode = Math.floor(100000 + Math.random() * 900000).toString();
  const ref = await addDoc(collection(db, 'bauCuaRooms'), {
    code: roomCode,
    hostId,
    hostName,
    hasPassword,
    password: hasPassword ? password : '',
    players: [{ id: hostId, name: hostName, ready: false, bets: {} }],
    status: 'waiting', // waiting | betting | result
    dice: [],
    countdown: 0,
    createdAt: serverTimestamp()
  });
  return { id: ref.id, code: roomCode };
};

export const listenRoom = (roomId, callback) =>
  onSnapshot(doc(db, 'bauCuaRooms', roomId), snap => {
    if (snap.exists()) callback({ id: snap.id, ...snap.data() });
  });

export const getRoomByCode = async (code) => {
  const q = query(collection(db, 'bauCuaRooms'), where('code', '==', code));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() };
};

export const updateRoom = (roomId, data) =>
  updateDoc(doc(db, 'bauCuaRooms', roomId), data);

export const deleteRoom = (roomId) =>
  deleteDoc(doc(db, 'bauCuaRooms', roomId));
