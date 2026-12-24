// A tiny in-memory stand-in for the Supabase query builder calls that src/lib/stamps.ts makes.
// Made-up data only; nothing here talks to a network or a real database.
import { randomUUID } from "node:crypto";

export const tables = { customers: [], loyalty_cards: [], stamp_events: [] };
export const faults = { failEventInsert: false };

export function reset() {
  for (const t of Object.values(tables)) t.length = 0;
  faults.failEventInsert = false;
}

const unique = {
  customers: [["phone"]],
  loyalty_cards: [["shop_id", "customer_id"]],
  stamp_events: [],
};

function get(row, path) {
  return path.split(".").reduce((v, k) => (v == null ? undefined : v[k]), row);
}

class Query {
  constructor(table) {
    this.table = table;
    this.op = "select";
    this.filters = [];
    this.mode = "many";
    this.embedCustomers = false;
  }
  select(cols = "*") {
    if (cols.includes("customers!inner")) this.embedCustomers = true;
    return this;
  }
  insert(values) { this.op = "insert"; this.values = values; return this; }
  update(values) { this.op = "update"; this.values = values; return this; }
  eq(col, v) { this.filters.push((r) => get(r, col) === v); return this; }
  is(col, v) { this.filters.push((r) => (get(r, col) ?? null) === v); return this; }
  like(col, pattern) {
    const suffix = pattern.replace(/^%/, "");
    this.filters.push((r) => String(get(r, col)).endsWith(suffix));
    return this;
  }
  maybeSingle() { this.mode = "maybe"; return this; }
  single() { this.mode = "single"; return this; }
  then(resolve, reject) {
    return Promise.resolve().then(() => this.run()).then(resolve, reject);
  }
  shape(rows) {
    const copies = rows.map((r) => structuredClone(r));
    if (this.mode === "many") return { data: copies, error: null };
    if (copies.length === 0) {
      return this.mode === "single"
        ? { data: null, error: { message: "no rows" } }
        : { data: null, error: null };
    }
    return { data: copies[0], error: null };
  }
  run() {
    const rows = tables[this.table];
    if (this.op === "insert") {
      if (this.table === "stamp_events" && faults.failEventInsert) {
        return { data: null, error: { message: "simulated outage" } };
      }
      const row = { id: randomUUID(), created_at: new Date().toISOString(), ...this.values };
      for (const cols of unique[this.table]) {
        if (rows.some((r) => cols.every((c) => r[c] === row[c]))) {
          return { data: null, error: { code: "23505", message: "duplicate key" } };
        }
      }
      rows.push(row);
      return this.shape([row]);
    }
    let view = rows;
    if (this.embedCustomers) {
      view = rows.map((r) => ({ ...r, customers: tables.customers.find((c) => c.id === r.customer_id) }));
    }
    const matched = view.filter((r) => this.filters.every((f) => f(r)));
    if (this.op === "update") {
      for (const m of matched) Object.assign(rows.find((r) => r.id === m.id), this.values);
      return this.shape(matched.map((m) => rows.find((r) => r.id === m.id)));
    }
    return this.shape(matched);
  }
}

export const db = { from: (table) => new Query(table) };
