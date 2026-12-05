/**
 * OutputCell.jsx
 *
 * Displays the output of a code cell execution directly underneath it.
 * Handles: stdout, stderr, errors, and empty output.
 */

import React from 'react';

export default function OutputCell({ output }) {
  if (!output) return null;

  const { stdout, stderr, error, empty } = output;
  const hasError = !!error || !!stderr;
  const hasOutput = !!stdout || hasError;

  if (!hasOutput && !empty) return null;

  return (
    <div className={`output-cell ${hasError ? 'output-error' : 'output-success'}`}>
      <div className="output-label">
        {hasError ? '⚠ Error' : '● Output'}
      </div>
      <div className="output-content">
        {stdout && (
          <pre className="output-stdout">{stdout}</pre>
        )}
        {(error || stderr) && (
          <pre className="output-stderr">{error || stderr}</pre>
        )}
        {empty && !hasError && (
          <span className="output-empty">No output</span>
        )}
      </div>
    </div>
  );
}

