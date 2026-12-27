import {
  type Data,
  type Base,
  site,
  org,
  collections,
  validate,
  scoped,
  actor,
  now,
  lookup,
} from "./model";
import { seed } from "./seed";
export type Files = Map<string, Blob>;
const key = org + "/" + site;
function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open("aire-demo-v2", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("data");
      r.result.createObjectStore("files");
    };
    r.onerror = () => reject(r.error);
    r.onsuccess = () => resolve(r.result);
  });
}
async function read<T>(store: string, id: string) {
  const db = await database();
  try {
    return await new Promise<T>((resolve, reject) => {
      const r = db.transaction(store).objectStore(store).get(id);
      r.onerror = () => reject(r.error);
      r.onsuccess = () => resolve(r.result);
    });
  } finally {
    db.close();
  }
}
export async function fileData(d: Data, id: string) {
  if (
    !d.docs.some(
      (f) =>
        !f.deleted &&
        f.org === org &&
        f.site === site &&
        f.versions.some((v) => v.id === id),
    )
  )
    throw Error("File unavailable.");
  const b = await read<Blob>("files", key + "/" + id);
  if (!b) throw Error("Missing file in this browser.");
  return b;
}
export function authorize(d: Data, reader: boolean) {
  if (reader || lookup(d.members, actor).role !== "Manager")
    throw Error("Read-only access.");
}
export function audit(old: Data, d: Data, action: string) {
  for (const name of collections) {
    if (name === "changes") continue;
    const before: Base[] = old[name],
      after: Base[] = d[name];
    for (const row of [
      ...after,
      ...before.filter((b) => !after.some((a) => a.id === b.id)),
    ]) {
      const a = before.find((v) => v.id === row.id),
        b = after.find((v) => v.id === row.id);
      function fields(r?: Base) {
        const obj: Record<string, unknown> = { ...r };
        delete obj.id;
        delete obj.site;
        delete obj.org;
        Object.assign(obj, obj.fields, obj.terms);
        delete obj.fields;
        delete obj.terms;
        return obj;
      }
      const x = fields(a),
        y = fields(b);
      const fmt = (v: unknown) =>
        v == null ? "" : typeof v === "string" ? v : JSON.stringify(v);
      const changes: [string, string, string][] = [];
      for (const k of new Set([...Object.keys(x), ...Object.keys(y)]))
        if (fmt(x[k]) !== fmt(y[k])) changes.push([k, fmt(x[k]), fmt(y[k])]);
      if (!changes.length) continue;
      const info = b ? y : x;
      const label =
        info.subject ||
        info.name ||
        info["Site name"] ||
        info.first ||
        info["Tenant Site ID"] ||
        info.person ||
        name;
      d.changes.unshift({
        ...scoped(),
        time: now(),
        actor,
        entity: name,
        target: row.id,
        record: String(label),
        action,
        fields: changes,
      });
    }
  }
}
export async function persist(
  d: Data,
  files: Files,
  reader: boolean,
  reset = false,
) {
  authorize(d, reader);
  validate(d);
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(["data", "files"], "readwrite"),
        data = tx.objectStore("data"),
        blobs = tx.objectStore("files");
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error || Error("Save cancelled."));
      const r = data.get(key);
      r.onsuccess = () => {
        if ((r.result?.revision ?? 0) !== d.revision) {
          reject(Error("Site changed in another tab. Reload before saving."));
          tx.abort();
          return;
        }
        try {
          if (reset)
            blobs.delete(IDBKeyRange.bound(key + "/", key + "/\uffff"));
          files.forEach((blob, id) => blobs.add(blob, key + "/" + id));
          d.revision++;
          data.put(d, key);
        } catch (error) {
          tx.abort();
          reject(error);
        }
      };
    });
  } finally {
    db.close();
  }
}
export async function load(reset = false, reader = false) {
  const stored = await read<Data>("data", key);
  if (stored) validate(stored);
  if (stored && !reset) return stored;
  const { d, files } = await seed();
  d.revision = stored?.revision ?? 0;
  await persist(d, files, reader, true);
  return d;
}
