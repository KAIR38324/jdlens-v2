// Vitest setup: installs the in-memory IndexedDB implementation before any
// module under test (Dexie captures globals at import time).
import "fake-indexeddb/auto";
