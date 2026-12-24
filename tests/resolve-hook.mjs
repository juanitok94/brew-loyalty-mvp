// "@/lib/db" → the in-memory fake; any other "@/x" → src/x.ts
const fakeDb = new URL("./fake-db.mjs", import.meta.url).href;
const src = new URL("../src/", import.meta.url);

export async function resolve(specifier, context, next) {
  if (specifier === "@/lib/db") return { url: fakeDb, shortCircuit: true };
  if (specifier.startsWith("@/")) {
    return { url: new URL(specifier.slice(2) + ".ts", src).href, shortCircuit: true };
  }
  return next(specifier, context);
}
