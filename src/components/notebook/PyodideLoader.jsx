/**
 * PyodideLoader.jsx
 *
 * A banner that appears while Pyodide is booting (~3-5s on first load).
 * Shows a progress animation and explains what's happening to the student.
 * Disappears automatically once Pyodide is ready.
 */

import React, { useState, useEffect } from 'react';

const MESSAGES = [
  'Loading Python runtime…',
  'Initializing the Python interpreter…',
  'Almost ready — setting up the exercise environment…',
];

export default function PyodideLoader() {
  const [msgIdx, setMsgIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setMsgIdx((i) => (i + 1) % MESSAGES.length);
    }, 1800);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="pyodide-loader-banner" role="status" aria-live="polite">
      <div className="pyodide-loader-inner">
        <div className="pyodide-spinner">
          <span className="pyodide-spinner-ring" />
        </div>
        <div className="pyodide-loader-text">
          <p className="pyodide-loader-message">{MESSAGES[msgIdx]}</p>
          <p className="pyodide-loader-sub">
            Python runs entirely in your browser — no server required.
            This only happens once per session.
          </p>
        </div>
      </div>
    </div>
  );
}

