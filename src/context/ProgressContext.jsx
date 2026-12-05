/**
 * ProgressContext.jsx
 *
 * Global React context providing progress state and actions to the whole app.
 * Wraps useProgress hook.
 */

import React, { createContext, useContext } from 'react';
import { useProgress } from '../hooks/useProgress.js';

const ProgressContext = createContext(null);

export function ProgressProvider({ children }) {
  const progressApi = useProgress();
  return (
    <ProgressContext.Provider value={progressApi}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgressContext() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgressContext must be used inside ProgressProvider');
  return ctx;
}

