/**
 * Firestore en memoria para el MODO DEMO.
 *
 * Implementa solo el subconjunto de la API de firebase-admin que usan los
 * repositorios de Nail Chic (collection, doc, add, set, update, delete, get,
 * where, orderBy, limit, startAfter, select, count). Los datos viven en la
 * memoria del proceso y se pierden al reiniciarlo. No se usa en producción.
 */
import * as admin from "firebase-admin";

type Data = Record<string, any>;
const Timestamp = admin.firestore.Timestamp;
const FieldValue = admin.firestore.FieldValue;
const SERVER_TS = FieldValue.serverTimestamp();

const store = new Map<string, Map<string, Data>>(); // ruta de colección -> id -> datos

function col(path: string): Map<string, Data> {
  let c = store.get(path);
  if (!c) {
    c = new Map();
    store.set(path, c);
  }
  return c;
}

let counter = 0;
function autoId(): string {
  counter += 1;
  return `demo${Date.now().toString(36)}${counter.toString(36)}`.slice(0, 20);
}

function clone<T>(v: T): T {
  if (v instanceof Timestamp) return v;
  if (v instanceof Date) return new Date(v.getTime()) as any;
  if (Array.isArray(v)) return v.map(clone) as any;
  if (v && typeof v === "object") {
    const out: Data = {};
    for (const [k, x] of Object.entries(v)) out[k] = clone(x);
    return out as T;
  }
  return v;
}

// Resuelve FieldValue.serverTimestamp() y convierte Date a Timestamp, como Firestore.
function resolve(v: any): any {
  if (v instanceof FieldValue) {
    if (v.isEqual(SERVER_TS)) return Timestamp.now();
    throw new Error("Modo demo: FieldValue no soportado");
  }
  if (v instanceof Date) return Timestamp.fromDate(v);
  if (v instanceof Timestamp) return v;
  if (Array.isArray(v)) return v.map(resolve);
  if (v && typeof v === "object") {
    const out: Data = {};
    for (const [k, x] of Object.entries(v)) {
      if (x !== undefined) out[k] = resolve(x);
    }
    return out;
  }
  return v;
}

function getPath(obj: Data, field: string): any {
  return field.split(".").reduce((o: any, k) => (o == null ? undefined : o[k]), obj);
}

function setPath(obj: Data, field: string, value: any) {
  const keys = field.split(".");
  let o = obj;
  for (const k of keys.slice(0, -1)) {
    if (o[k] == null || typeof o[k] !== "object") o[k] = {};
    o = o[k];
  }
  o[keys[keys.length - 1]] = value;
}

function cmpVal(v: any): any {
  if (v instanceof Timestamp) return v.toMillis();
  if (v instanceof Date) return v.getTime();
  return v;
}

function compare(a: any, b: any): number {
  const x = cmpVal(a);
  const y = cmpVal(b);
  if (x === y) return 0;
  if (x === undefined || x === null) return -1;
  if (y === undefined || y === null) return 1;
  return x < y ? -1 : 1;
}

function eq(a: any, b: any): boolean {
  return compare(a, b) === 0;
}

class DocSnap {
  constructor(public ref: DocRef, private _data: Data | undefined) {}
  get id() { return this.ref.id; }
  get exists() { return this._data !== undefined; }
  data() { return this._data === undefined ? undefined : clone(this._data); }
  get(field: string) { return this._data === undefined ? undefined : getPath(this._data, field); }
  get createTime() { return Timestamp.now(); }
  get updateTime() { return Timestamp.now(); }
}

class QuerySnap {
  constructor(public docs: DocSnap[]) {}
  get empty() { return this.docs.length === 0; }
  get size() { return this.docs.length; }
  forEach(fn: (d: DocSnap) => void) { this.docs.forEach(fn); }
}

class DocRef {
  constructor(public parentPath: string, public id: string) {}
  get path() { return `${this.parentPath}/${this.id}`; }
  collection(name: string) { return new CollectionRef(`${this.path}/${name}`); }
  async get() { return new DocSnap(this, col(this.parentPath).get(this.id)); }
  async set(data: Data, opts?: { merge?: boolean }) {
    const c = col(this.parentPath);
    const next = resolve(clone(data));
    c.set(this.id, opts?.merge ? { ...(c.get(this.id) ?? {}), ...next } : next);
    return { writeTime: Timestamp.now() };
  }
  async update(data: Data) {
    const c = col(this.parentPath);
    const current = c.get(this.id);
    if (!current) {
      const err: any = new Error(`5 NOT_FOUND: No document to update: ${this.path}`);
      err.code = 5;
      throw err;
    }
    const next = clone(current);
    for (const [k, v] of Object.entries(data)) setPath(next, k, resolve(v));
    c.set(this.id, next);
    return { writeTime: Timestamp.now() };
  }
  async delete() {
    col(this.parentPath).delete(this.id);
    return { writeTime: Timestamp.now() };
  }
}

type Filter = { field: string; op: string; value: any };

class Query {
  constructor(
    public path: string,
    protected filters: Filter[] = [],
    protected orders: { field: string; dir: "asc" | "desc" }[] = [],
    protected max?: number,
    protected after?: any[],
  ) {}

  where(field: string, op: string, value: any): Query {
    return new Query(this.path, [...this.filters, { field, op, value }], this.orders, this.max, this.after);
  }
  orderBy(field: string, dir: "asc" | "desc" = "asc"): Query {
    return new Query(this.path, this.filters, [...this.orders, { field, dir }], this.max, this.after);
  }
  limit(n: number): Query {
    return new Query(this.path, this.filters, this.orders, n, this.after);
  }
  startAfter(...values: any[]): Query {
    return new Query(this.path, this.filters, this.orders, this.max, values);
  }
  select(..._fields: string[]): Query {
    return this; // la proyección no cambia el resultado en memoria
  }
  count() {
    return { get: async () => { const s = await this.get(); return { data: () => ({ count: s.size }) }; } };
  }

  private matches(d: Data): boolean {
    return this.filters.every(({ field, op, value }) => {
      const v = field === "__name__" ? undefined : getPath(d, field);
      switch (op) {
        case "==": return eq(v, value);
        case "!=": return !eq(v, value);
        case "<": return compare(v, value) < 0;
        case "<=": return compare(v, value) <= 0;
        case ">": return compare(v, value) > 0;
        case ">=": return compare(v, value) >= 0;
        case "in": return (value as any[]).some((x) => eq(v, x));
        case "not-in": return !(value as any[]).some((x) => eq(v, x));
        case "array-contains": return Array.isArray(v) && v.some((x) => eq(x, value));
        case "array-contains-any": return Array.isArray(v) && v.some((x) => (value as any[]).some((y) => eq(x, y)));
        default: throw new Error(`Modo demo: operador no soportado ${op}`);
      }
    });
  }

  async get(): Promise<QuerySnap> {
    let rows = [...col(this.path).entries()].filter(([, d]) => this.matches(d));
    for (const { field, dir } of [...this.orders].reverse()) {
      rows = rows.sort(([, a], [, b]) => (dir === "desc" ? -1 : 1) * compare(getPath(a, field), getPath(b, field)));
    }
    if (this.after && this.orders.length) {
      const cursor = this.after[0] instanceof DocSnap ? (this.after[0] as DocSnap).data() : null;
      const idx = rows.findIndex(([id, d]) =>
        cursor ? id === (this.after![0] as DocSnap).id : eq(getPath(d, this.orders[0].field), this.after![0]));
      rows = idx >= 0 ? rows.slice(idx + 1) : rows;
    }
    if (this.max !== undefined) rows = rows.slice(0, this.max);
    return new QuerySnap(rows.map(([id, d]) => new DocSnap(new DocRef(this.path, id), d)));
  }
}

class CollectionRef extends Query {
  constructor(path: string) { super(path); }
  get id() { return this.path.split("/").pop()!; }
  doc(id?: string) { return new DocRef(this.path, id ?? autoId()); }
  async add(data: Data) {
    const ref = this.doc();
    await ref.set(data);
    return ref;
  }
  async listDocuments() {
    return [...col(this.path).keys()].map((id) => new DocRef(this.path, id));
  }
}

class WriteBatch {
  private ops: (() => Promise<unknown>)[] = [];
  set(ref: DocRef, data: Data, opts?: { merge?: boolean }) { this.ops.push(() => ref.set(data, opts)); return this; }
  update(ref: DocRef, data: Data) { this.ops.push(() => ref.update(data)); return this; }
  delete(ref: DocRef) { this.ops.push(() => ref.delete()); return this; }
  async commit() { for (const op of this.ops) await op(); return []; }
}

export const memoryFirestore = {
  collection: (name: string) => new CollectionRef(name),
  batch: () => new WriteBatch(),
  doc: (path: string) => {
    const parts = path.split("/");
    return new DocRef(parts.slice(0, -1).join("/"), parts[parts.length - 1]);
  },
  settings: () => undefined,
};
