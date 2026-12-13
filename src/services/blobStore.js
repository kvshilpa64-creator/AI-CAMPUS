import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, isFirebaseConfigured } from './firebase';

const DB_NAME = 'campus_crew_blobs';
const STORE_NAME = 'files';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads a File (image/PDF) to Firebase Storage if configured,
 * or persists it in IndexedDB + returns a persistent reference so it survives page reloads.
 */
export async function uploadCampusFile(file, folder = 'general') {
  if (!file) return null;

  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

  if (isFirebaseConfigured && storage) {
    const storageRef = ref(storage, `uploads/${folder}/${safeName}`);
    const snapshot = await uploadBytes(storageRef, file);
    const url = await getDownloadURL(snapshot.ref);
    return {
      id: safeName,
      name: file.name,
      type: file.type,
      size: file.size,
      url,
      storagePath: snapshot.ref.fullPath,
    };
  }

  // Local persistent fallback via IndexedDB
  const dataUrl = await fileToDataUrl(file);
  const id = `blob_${safeName}`;
  const db = await openDB();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({
      id,
      name: file.name,
      type: file.type,
      size: file.size,
      dataUrl,
      createdAt: new Date().toISOString(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return {
    id,
    name: file.name,
    type: file.type,
    size: file.size,
    url: dataUrl,
    localBlobId: id,
  };
}
