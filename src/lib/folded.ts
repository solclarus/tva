import { storedState } from "./stored-state";

// The groups folded away in the lists and tiles (a franchise or an Earth
// of the works, an Earth of the characters), remembered on this device.
const store = storedState<ReadonlySet<string>>(
  "marvel-timeline:folded",
  (raw) => {
    try {
      const keys: unknown = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(keys) ? keys.filter((k) => typeof k === "string") : []);
    } catch {
      return new Set();
    }
  },
  (folded) => JSON.stringify([...folded]),
);

// Every group of one kind open again (`works:` or `characters:`).
export function unfoldAll(prefix: string) {
  store.set(new Set([...store.get()].filter((key) => !key.startsWith(prefix))));
}

export function useFolded() {
  const [folded, set] = store.use();
  return {
    isFolded: (key: string) => folded.has(key),
    toggle: (key: string) => {
      const next = new Set(folded);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      set(next);
    },
  };
}
