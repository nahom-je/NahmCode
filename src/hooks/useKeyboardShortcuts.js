/**
 * useKeyboardShortcuts.js
 *
 * Attaches keyboard shortcuts to a code cell.
 * Ctrl/Cmd + Enter → run the cell.
 */

import { useEffect } from 'react';

/**
 * @param {Object} params
 * @param {Function} params.onRun - Called when Ctrl/Cmd+Enter is pressed
 * @param {boolean} [params.enabled=true] - Whether shortcuts are active
 */
export function useKeyboardShortcuts({ onRun, enabled = true }) {
  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(e) {
      const isMac = navigator.platform.toUpperCase().includes('MAC');
      const modifier = isMac ? e.metaKey : e.ctrlKey;

      if (modifier && e.key === 'Enter') {
        e.preventDefault();
        onRun?.();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onRun, enabled]);
}

