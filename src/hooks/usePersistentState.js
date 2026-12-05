/**
 * usePersistentState.js
 *
 * Drop-in replacement for useState that persists to localStorage.
 * Handles JSON serialization/deserialization automatically.
 *
 * Usage:
 *   const [progress, setProgress] = usePersistentState('nohmcode_progress', defaultValue);
 */

import { useState, useEffect, useCallback } from 'react';

export function usePersistentState(key, defaultValue) {
  const [state, setState] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored !== null ? JSON.parse(stored) : defaultValue;
    } catch {
      return defaultValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch (e) {
      console.warn(`[usePersistentState] Failed to save key "${key}":`, e);
    }
  }, [key, state]);

  const setPersistentState = useCallback(
    (valueOrUpdater) => {
      setState((prev) => {
        const next =
          typeof valueOrUpdater === 'function' ? valueOrUpdater(prev) : valueOrUpdater;
        return next;
      });
    },
    []
  );

  return [state, setPersistentState];
}

