// Lets plain Node run the app's TypeScript lib files with an in-memory database.
// Usage: node --experimental-strip-types --import ./tests/register.mjs --test tests/
import { register } from "node:module";
register("./resolve-hook.mjs", import.meta.url);
