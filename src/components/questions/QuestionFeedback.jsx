/**
 * QuestionFeedback.jsx
 *
 * Displays the result of q.check() directly underneath the check cell.
 * Shows: correct/incorrect status, message, XP award, test case results.
 */

import React from 'react';

export default function QuestionFeedback({ result }) {
  if (!result) return null;

  const { correct, message, detail, xp, xpLabel, tests, firstAttempt } = result;

  return (
    <div className={`feedback-cell ${correct ? 'feedback-correct' : 'feedback-incorrect'}`}>
      {/* Main message */}
      <div className="feedback-header">
        <span className="feedback-icon">{correct ? '✅' : '❌'}</span>
        <span className="feedback-message">{message}</span>
        {xpLabel && (
          <span className="feedback-xp">{xpLabel}</span>
        )}
      </div>

      {/* Detail */}
      {detail && (
        <p className="feedback-detail">{detail}</p>
      )}

      {/* First-attempt bonus badge */}
      {correct && firstAttempt && (
        <div className="feedback-bonus">
          ⚡ First-attempt bonus! Full XP earned.
        </div>
      )}

      {/* Test results */}
      {tests && tests.length > 0 && (
        <div className="feedback-tests">
          {tests.map((t, i) => (
            <div key={i} className={`test-item ${t.passed ? 'test-pass' : 'test-fail'}`}>
              <span className="test-status">{t.passed ? '✓' : '✗'}</span>
              <span className="test-description">{t.description}</span>
              {!t.passed && t.got !== undefined && (
                <span className="test-got">got {JSON.stringify(t.got)}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

