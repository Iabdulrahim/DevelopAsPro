// Test-only module hook: `server-only` is aliased by Next.js at build time but is not an installed
// package, so map it to an empty module when server modules (e.g. the PPTX generators) are tested.
// registerHooks (Node 22.15+) applies to both import and require.
import { registerHooks } from "node:module";

const empty = new URL("./server-only.cjs", import.meta.url).href;

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { url: empty, format: "commonjs", shortCircuit: true };
    return next(specifier, context);
  },
});
