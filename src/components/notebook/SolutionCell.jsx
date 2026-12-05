/**
 * SolutionCell.jsx
 *
 * Displays the complete solution + "Why it works" explanation.
 * Locked until the student has attempted q.check() at least once.
 */

import React from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { EditorView } from '@codemirror/view';

const readOnlyTheme = EditorView.theme({
  '&': {
    fontSize: '13.5px',
    fontFamily: '"JetBrains Mono", monospace',
    backgroundColor: '#FEF9EE',
  },
  '.cm-content': { padding: '12px 0' },
  '.cm-line': { padding: '0 16px' },
  '.cm-gutters': {
    backgroundColor: '#FDF3DC',
    color: '#B45309',
    borderRight: '1px solid #FDE68A',
    minWidth: '40px',
    padding: '0 4px',
  },
});

export default function SolutionCell({ solution, locked }) {
  if (!solution) return null;

  if (locked) {
    return (
      <div className="solution-cell solution-locked">
        <div className="solution-header">
          <span className="solution-icon">🔒</span>
          <span className="solution-title">Solution Locked</span>
        </div>
        <p className="solution-lock-message">
          Attempt the question first — call <code>q.check()</code> before viewing the solution.
        </p>
      </div>
    );
  }

  return (
    <div className="solution-cell solution-unlocked">
      <div className="solution-header">
        <span className="solution-icon">✨</span>
        <span className="solution-title">Solution</span>
        <span className="solution-badge">Review flagged</span>
      </div>
      <div className="solution-code">
        <CodeMirror
          value={solution.code}
          extensions={[python(), readOnlyTheme]}
          readOnly
          basicSetup={{
            lineNumbers: true,
            highlightActiveLine: false,
            foldGutter: false,
            autocompletion: false,
          }}
        />
      </div>
      {solution.explanation && (
        <div className="solution-explanation">
          <h4 className="explanation-title">Why it works</h4>
          <p className="explanation-text">{solution.explanation}</p>
        </div>
      )}
    </div>
  );
}

