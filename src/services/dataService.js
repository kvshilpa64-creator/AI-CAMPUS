import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { INITIAL_SEED } from '../data/seedData';

const STORAGE_KEY = 'campus_crew_db_v1';

function readLocalStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SEED));
      return structuredClone(INITIAL_SEED);
    }
    const parsed = JSON.parse(raw);
    // Ensure all collections exist
    const merged = { ...structuredClone(INITIAL_SEED), ...parsed };
    return merged;
  } catch {
    return structuredClone(INITIAL_SEED);
  }
}

function writeLocalStore(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export async function loadAllCollections() {
  if (isFirebaseConfigured && db) {
    try {
      const keys = Object.keys(INITIAL_SEED);
      const result = {};
      await Promise.all(
        keys.map(async (key) => {
          const snap = await getDocs(collection(db, key));
          if (snap.empty) {
            result[key] = INITIAL_SEED[key];
          } else {
            result[key] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          }
        })
      );
      return result;
    } catch (err) {
      console.warn('Firestore load failed, falling back to local store:', err);
    }
  }
  return readLocalStore();
}

export async function saveRecord(collectionName, record) {
  const item = {
    ...record,
    id: record.id || `${collectionName.slice(0, 3)}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, collectionName, item.id), item, { merge: true });
    } catch (err) {
      console.warn(`Firestore saveRecord(${collectionName}) failed:`, err);
    }
  }

  const store = readLocalStore();
  const list = store[collectionName] || [];
  const idx = list.findIndex((x) => x.id === item.id);
  if (idx >= 0) {
    list[idx] = item;
  } else {
    list.unshift(item);
  }
  store[collectionName] = list;
  writeLocalStore(store);
  return item;
}

export async function deleteRecord(collectionName, id) {
  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, collectionName, id));
    } catch (err) {
      console.warn(`Firestore deleteRecord(${collectionName}) failed:`, err);
    }
  }

  const store = readLocalStore();
  store[collectionName] = (store[collectionName] || []).filter((x) => x.id !== id);
  writeLocalStore(store);
}

export async function replaceCollection(collectionName, items) {
  if (isFirebaseConfigured && db) {
    try {
      await Promise.all(
        items.map((item) => setDoc(doc(db, collectionName, item.id), item, { merge: true }))
      );
    } catch (err) {
      console.warn(`Firestore replaceCollection(${collectionName}) failed:`, err);
    }
  }
  const store = readLocalStore();
  store[collectionName] = items;
  writeLocalStore(store);
}

export function resetLocalDemoDatabase() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SEED));
  return structuredClone(INITIAL_SEED);
}
