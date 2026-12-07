const storage = new Map<string, string>();

const createStorage = (): Storage => {
  const getItem = (key: string): string | null => storage.get(key) ?? null;
  const setItem = (key: string, value: string): void => {
    storage.set(key, value);
  };
  const removeItem = (key: string): void => {
    storage.delete(key);
  };
  const clear = (): void => {
    storage.clear();
  };

  return {
    getItem,
    setItem,
    removeItem,
    clear,
    get length(): number {
      return storage.size;
    },
    key: (index: number): string | null => {
      const keys = Array.from(storage.keys());
      return keys[index] ?? null;
    },
  } as Storage;
};

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  get: () => createStorage(),
});
