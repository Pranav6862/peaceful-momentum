import { useRef, useState } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      return initialValue;
    }
  });

  const currentValue = useRef(storedValue);

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore =
        value instanceof Function ? value(currentValue.current) : value;
      currentValue.current = valueToStore;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };

  // Used after a backup has already been written successfully to storage.
  const replaceInMemory = (value: T) => {
    currentValue.current = value;
    setStoredValue(value);
  };

  return [storedValue, setValue, replaceInMemory] as const;
}
