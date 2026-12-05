/**
 * HintCell.jsx
 *
 * Displays one hint at a time, progressively revealed.
 * Students call q0.hint() in a code cell, which triggers this component
 * to reveal the next hint level.
 */

import React from 'react';

export default function HintCell({ hints, currentLevel }) {
  if (!hints || hints.length === 0) return null;
  if (currentLevel === 0) return null;

  const visibleHints = hints.slice(0, currentLevel);

  return (
    <div className="hint-cell">
      <div className="hint-header">
        <span className="hint-icon">💡</span>
        <span className="hint-title">
          Hint {currentLevel} of {hints.length}
        </span>
      </div>
      <div className="hint-content">
        {visibleHints.map((hint, i) => (
          <div
            key={i}
            className={`hint-item ${i === visibleHints.length - 1 ? 'hint-item-latest' : 'hint-item-previous'}`}
          >
            {i < visibleHints.length - 1 && (
              <span className="hint-level-label">Hint {i + 1}:</span>
            )}
            <p>{hint}</p>
          </div>
        ))}
        {currentLevel < hints.length && (
          <p className="hint-more-available">
            More hints available — call <code>q.hint()</code> again.
          </p>
        )}
        {currentLevel >= hints.length && (
          <p className="hint-exhausted">
            All hints revealed. Still stuck? Try <code>q.solution()</code>.
          </p>
        )}
      </div>
    </div>
  );
}

