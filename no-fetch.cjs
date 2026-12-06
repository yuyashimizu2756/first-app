// Node 18+ ships a global fetch, which makes source-map@0.7.3 (used by the
// Angular 8 CLI) take its browser code path and fail on `ng build` with
// "You must provide the URL of lib/mappings.wasm". Clearing it restores the
// Node code path. See SECURITY.md.
globalThis.fetch = undefined;
