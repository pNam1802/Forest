// Lets Node's built-in test runner load the app's TypeScript modules:
// resolves the "@/..." alias and extensionless relative imports to .ts files.
// Node strips TypeScript types natively (Node >= 23.6).
// Usage: node --import ./scripts/test-register.mjs --test "src/**/*.test.ts"
import { registerHooks } from "node:module";

const SRC = new URL("../src/", import.meta.url).href;
const RETRY = new Set(["ERR_MODULE_NOT_FOUND", "ERR_UNSUPPORTED_DIR_IMPORT"]);

registerHooks({
  resolve(specifier, context, nextResolve) {
    // "server-only" throws outside the React server build; tests run on the server anyway.
    if (specifier === "server-only") return { url: "data:text/javascript,export {};", shortCircuit: true };
    const spec = specifier.startsWith("@/") ? SRC + specifier.slice(2) : specifier;
    if (!spec.startsWith(".") && !spec.startsWith("file:")) return nextResolve(spec, context);
    try {
      return nextResolve(spec, context);
    } catch (err) {
      if (!RETRY.has(err?.code)) throw err;
      for (const suffix of [".ts", ".tsx", "/index.ts"]) {
        try {
          return nextResolve(spec + suffix, context);
        } catch {
          /* try next */
        }
      }
      throw err;
    }
  },
});
