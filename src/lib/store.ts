/**
 * Storage layer with a small MongoDB-driver-style API.
 *
 *  - No MONGODB_URI  → documents live in data.json, queried in memory with `mingo`
 *                      (same query/aggregation language as MongoDB).
 *  - MONGODB_URI set → the same calls go to a real MongoDB through the official driver.
 *
 * On Vercel the project folder is read-only, so the JSON store copies data.json to /tmp
 * and writes there: changes last only until the server instance restarts.
 */
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { aggregate as mingoAggregate, find as mingoFind, update as mingoUpdate } from "mingo";
import type { MongoClient } from "mongodb";

/** Query / update / pipeline objects use MongoDB syntax (validated at runtime, typed loosely). */
export type Filter = Record<string, unknown>;
export type Update = Record<string, unknown>;
type Document = Record<string, unknown>;

export type Doc = { _id: string } & Record<string, unknown>;
export type FindOptions = { sort?: Record<string, 1 | -1>; limit?: number };
export type UpdateOptions = { upsert?: boolean };

export interface Collection<T extends { _id: string }> {
  find(filter?: Filter, opts?: FindOptions): Promise<T[]>;
  findOne(filter: Filter): Promise<T | null>;
  findById(id: string): Promise<T | null>;
  countDocuments(filter?: Filter): Promise<number>;
  aggregate<R = Document>(pipeline: Document[]): Promise<R[]>;
  insertOne(doc: Omit<T, "_id"> & { _id?: string }): Promise<T>;
  insertMany(docs: (Omit<T, "_id"> & { _id?: string })[]): Promise<T[]>;
  updateOne(filter: Filter, update: Update, opts?: UpdateOptions): Promise<void>;
  /** Writes a whole document back (replaces it by _id). */
  save(doc: T): Promise<void>;
  deleteOne(filter: Filter): Promise<void>;
}

/** 24-hex ids, same shape as MongoDB ObjectIds, so either backend accepts them. */
export const newId = () => randomBytes(12).toString("hex");

const COLLECTIONS = ["users", "companies", "zones", "settings", "counters", "parcels", "ledger"] as const;
export type CollectionName = (typeof COLLECTIONS)[number];

/* ======================= JSON file backend ======================= */

type Data = Record<CollectionName, Doc[]>;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const reviveDates = (_k: string, v: unknown) => (typeof v === "string" && ISO_DATE.test(v) ? new Date(v) : v);
const clone = <T,>(v: T): T => structuredClone(v);

function dataPaths() {
  const bundled = process.env.DATA_FILE ?? path.join(process.cwd(), "data.json");
  // Vercel's filesystem is read-only except /tmp.
  const writable = process.env.VERCEL ? "/tmp/delivery-data.json" : bundled;
  return { bundled, writable };
}

class JsonStore {
  private data: Data;
  private file: string;

  constructor() {
    const { bundled, writable } = dataPaths();
    this.file = writable;
    const source = fs.existsSync(writable) ? writable : bundled;
    const raw = fs.existsSync(source) ? JSON.parse(fs.readFileSync(source, "utf8"), reviveDates) : {};
    this.data = Object.fromEntries(COLLECTIONS.map((c) => [c, Array.isArray(raw[c]) ? raw[c] : []])) as Data;
  }

  rows(name: CollectionName) {
    return this.data[name];
  }

  persist() {
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file);
  }

  collection<T extends { _id: string }>(name: CollectionName): Collection<T> {
    const rows = () => this.rows(name) as unknown as T[];
    const match = (filter: object = {}) => mingoFind(rows(), filter as never).all() as T[];
    const persist = () => this.persist();

    return {
      async find(filter = {}, opts = {}) {
        let cursor = mingoFind(rows(), filter as never);
        if (opts.sort) cursor = cursor.sort(opts.sort);
        if (opts.limit) cursor = cursor.limit(opts.limit);
        return clone(cursor.all() as T[]);
      },
      async findOne(filter) {
        const r = match(filter)[0];
        return r ? clone(r) : null;
      },
      async findById(id) {
        const r = rows().find((d) => d._id === id);
        return r ? clone(r) : null;
      },
      async countDocuments(filter = {}) {
        return match(filter).length;
      },
      async aggregate<R>(pipeline: Document[]) {
        return clone(mingoAggregate(rows(), pipeline as never) as R[]);
      },
      async insertOne(doc) {
        const full = { ...clone(doc), _id: doc._id ?? newId() } as T;
        rows().push(full);
        persist();
        return clone(full);
      },
      async insertMany(docs) {
        const full = docs.map((d) => ({ ...clone(d), _id: d._id ?? newId() }) as T);
        rows().push(...full);
        persist();
        return clone(full);
      },
      async updateOne(filter, update, opts = {}) {
        const target = match(filter)[0];
        if (target) {
          const { $setOnInsert: _ignored, ...rest } = update as Record<string, unknown>;
          void _ignored;
          if (Object.keys(rest).length) mingoUpdate(target as never, rest as never);
        } else if (opts.upsert) {
          const u = update as Record<string, Record<string, unknown> | undefined>;
          // Seed the new document from plain equality fields in the filter.
          const base = Object.fromEntries(Object.entries(filter).filter(([k, v]) => !k.startsWith("$") && (typeof v !== "object" || v === null || v instanceof Date)));
          const doc = { _id: newId(), ...base, ...(u.$setOnInsert ?? {}) } as T;
          const { $setOnInsert: _s, ...rest } = u;
          void _s;
          if (Object.keys(rest).length) mingoUpdate(doc as never, rest as never);
          rows().push(doc);
        } else return;
        persist();
      },
      async save(doc) {
        const list = rows();
        const i = list.findIndex((d) => d._id === doc._id);
        if (i >= 0) list[i] = clone(doc);
        else list.push(clone(doc));
        persist();
      },
      async deleteOne(filter) {
        const target = match(filter)[0];
        if (!target) return;
        const list = rows();
        list.splice(list.indexOf(target), 1);
        persist();
      },
    };
  }
}

/* ======================= MongoDB backend ======================= */

class MongoStore {
  constructor(private client: Promise<MongoClient>) {}

  collection<T extends { _id: string }>(name: CollectionName): Collection<T> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const col = async () => (await this.client).db().collection<any>(name);
    return {
      async find(filter = {}, opts = {}) {
        let c = (await col()).find(filter);
        if (opts.sort) c = c.sort(opts.sort);
        if (opts.limit) c = c.limit(opts.limit);
        return (await c.toArray()) as T[];
      },
      async findOne(filter) {
        return ((await (await col()).findOne(filter)) as T) ?? null;
      },
      async findById(id) {
        return ((await (await col()).findOne({ _id: id })) as T) ?? null;
      },
      async countDocuments(filter = {}) {
        return (await col()).countDocuments(filter);
      },
      async aggregate<R>(pipeline: Document[]) {
        return (await (await col()).aggregate(pipeline).toArray()) as R[];
      },
      async insertOne(doc) {
        const full = { ...doc, _id: doc._id ?? newId() };
        await (await col()).insertOne(full);
        return full as unknown as T;
      },
      async insertMany(docs) {
        const full = docs.map((d) => ({ ...d, _id: d._id ?? newId() }));
        if (full.length) await (await col()).insertMany(full);
        return full as unknown as T[];
      },
      async updateOne(filter, update, opts = {}) {
        await (await col()).updateOne(filter, update, { upsert: opts.upsert });
      },
      async save(doc) {
        await (await col()).replaceOne({ _id: doc._id }, doc, { upsert: true });
      },
      async deleteOne(filter) {
        await (await col()).deleteOne(filter);
      },
    };
  }
}

/* ======================= entry point ======================= */

declare global {
  var _store: JsonStore | MongoStore | undefined;
}

export function getStore() {
  if (global._store) return global._store;
  const uri = process.env.MONGODB_URI;
  if (uri) {
    // Loaded lazily so the JSON mode never needs the driver at runtime.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { MongoClient } = require("mongodb") as typeof import("mongodb");
    global._store = new MongoStore(new MongoClient(uri, { ignoreUndefined: true }).connect());
  } else {
    global._store = new JsonStore();
  }
  return global._store;
}

export const storageMode = () => (process.env.MONGODB_URI ? "mongodb" : "json");
