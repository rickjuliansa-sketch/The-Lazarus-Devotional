// Photos for logged dates.
//
// A photo is shrunk on the phone (longest side 1280 px, JPEG) before it is
// kept, so it stays small. It is stored on this device (IndexedDB in the web
// app, which has room for many photos) and, when the phones are linked, sent
// once to the couple's private space. The partner's phone fetches a photo the
// first time it is shown and keeps its own copy.

import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { newId } from '../store';
import { canSharePhotos, fetchPhoto, removePhoto, sendPhoto } from '../sync/sync';

const MAX_SIDE = 1280;
const MAX_CHARS = 900_000; // stays under the online space's 1 MB per photo

/** Picking photos works in the web app now; the phone-store app needs a photo picker added. */
export const photosSupported = Platform.OS === 'web' && typeof document !== 'undefined';

/* --------------------------- Local storage -------------------------- */

const DB = 'walking-together-photos';
const STORE = 'photos';
let dbPromise: Promise<IDBDatabase> | null = null;

function idb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function idbDo<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
  });
}

const useIdb = Platform.OS === 'web' && typeof indexedDB !== 'undefined';

async function getLocal(id: string): Promise<string | null> {
  try {
    if (useIdb) return (await idbDo<string | undefined>('readonly', (s) => s.get(id))) ?? null;
    return await AsyncStorage.getItem(`wt-photo:${id}`);
  } catch {
    return null;
  }
}

async function putLocal(id: string, data: string): Promise<void> {
  if (useIdb) await idbDo('readwrite', (s) => s.put(data, id));
  else await AsyncStorage.setItem(`wt-photo:${id}`, data);
}

async function deleteLocal(id: string): Promise<void> {
  try {
    if (useIdb) await idbDo('readwrite', (s) => s.delete(id));
    else await AsyncStorage.removeItem(`wt-photo:${id}`);
  } catch {
    // already gone
  }
}

/* ------------------------- Sending to partner ----------------------- */

const UNSENT = 'wt:photos-unsent';

async function unsent(): Promise<string[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(UNSENT)) ?? '[]');
  } catch {
    return [];
  }
}

async function setUnsent(ids: string[]) {
  await AsyncStorage.setItem(UNSENT, JSON.stringify(ids)).catch(() => {});
}

async function trySend(id: string, data: string): Promise<boolean> {
  if (!canSharePhotos()) return false;
  try {
    await sendPhoto(id, data);
    return true;
  } catch {
    return false;
  }
}

/** Send photos added before the phones were linked (or while offline). */
export async function sendWaitingPhotos(): Promise<void> {
  if (!canSharePhotos()) return;
  const ids = await unsent();
  if (!ids.length) return;
  const left: string[] = [];
  for (const id of ids) {
    const data = await getLocal(id);
    if (data && !(await trySend(id, data))) left.push(id);
  }
  await setUnsent(left);
}

/* ------------------------------ Public ------------------------------ */

/** Keep a picture (as a data URL) and return its id. */
export async function savePhoto(data: string): Promise<string> {
  const id = newId();
  await putLocal(id, data);
  if (!(await trySend(id, data))) await setUnsent([...(await unsent()), id]);
  return id;
}

export async function deletePhoto(id: string): Promise<void> {
  await deleteLocal(id);
  await setUnsent((await unsent()).filter((x) => x !== id));
  await removePhoto(id);
}

const memo = new Map<string, string>();

/** A photo's data URL: from this phone, or fetched once from the shared space. */
export function usePhoto(id: string | undefined): { uri: string | null; missing: boolean } {
  const [uri, setUri] = useState<string | null>(id ? memo.get(id) ?? null : null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (!id) return;
    let alive = true;
    (async () => {
      let data = memo.get(id) ?? (await getLocal(id));
      if (!data) {
        data = await fetchPhoto(id);
        if (data) await putLocal(id, data).catch(() => {});
      }
      if (!alive) return;
      if (data) {
        memo.set(id, data);
        setUri(data);
        setMissing(false);
      } else setMissing(true);
    })();
    return () => {
      alive = false;
    };
  }, [id]);
  return { uri, missing };
}

/** Web: open the photo picker and return shrunk pictures as data URLs. */
export function pickPhotos(opts: { camera?: 'user' | 'environment'; multiple?: boolean } = { multiple: true }): Promise<string[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = !!opts.multiple;
    if (opts.camera) input.setAttribute('capture', opts.camera); // opens the camera straight away on phones
    input.style.display = 'none';
    input.onchange = async () => {
      const files = Array.from(input.files ?? []).slice(0, 6);
      const out: string[] = [];
      for (const f of files) {
        const d = await shrink(f).catch(() => null);
        if (d) out.push(d);
      }
      input.remove();
      resolve(out);
    };
    document.body.appendChild(input);
    input.click();
  });
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Not a picture'));
    };
    img.src = url;
  });
}

async function shrink(file: File): Promise<string> {
  const img = await loadImage(file);
  let side = MAX_SIDE;
  for (let attempt = 0; attempt < 4; attempt++) {
    const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
    const data = canvas.toDataURL('image/jpeg', 0.78);
    if (data.length <= MAX_CHARS) return data;
    side = Math.round(side * 0.75);
  }
  throw new Error('Picture too large');
}
