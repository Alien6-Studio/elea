import type { Edition, EditionDocument } from "./document.js";

// A transaction is committed before the next write on this object store,
// including when the artist switches editions while a photograph is being saved.
let database: Promise<IDBDatabase> | undefined;
async function drafts() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("elea-studio-editions", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("drafts");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not read the Studio drafts."));
  }).catch((error) => {
    database = undefined;
    throw error;
  });
  return database;
}
export async function readDraft(id: Edition): Promise<unknown> {
  const db = await drafts();
  return new Promise((resolve, reject) => {
    const request = db.transaction("drafts").objectStore("drafts").get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not read the Studio drafts."));
  });
}
export async function saveDraft(doc: EditionDocument) {
  const db = await drafts();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("drafts", "readwrite");
    tx.objectStore("drafts").put(doc, doc.edition);
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error ?? new Error("Could not save the Studio draft."));
  });
}
