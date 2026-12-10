// Node 18 não expõe `crypto` global nos workers do Vitest; o Next já faz esse polyfill no app.
import { webcrypto } from "node:crypto";

if (!globalThis.crypto) Object.defineProperty(globalThis, "crypto", { value: webcrypto });
