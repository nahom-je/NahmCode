/**
 * NotebookProgress.jsx
 *
 * Displays a summary at the bottom of the notebook:
 * - How many questions completed
 * - XP earned in this topic
 * - Per-question status grid
 * - Encouragement message
 */

import React from 'react';

export default function NotebookProgress({ questions, questionStates, totalXP }) {
  const completed = questions.filter((q) => questionStates[q.id]?.completed);
  const needsReview = questions.filter((q) => questionStates[q.id]?.needsReview && !questionStates[q.id]?.completed);
  const topicXP = questions.reduce((sum, q) => sum + (questionStates[q.id]?.xpEarned || 0), 0);

  const passThreshold = 7;
  const passing = completed.length >= passThreshold;

  return (
    <div className="notebook-cell notebook-progress-cell">
      <div className="progress-header">
        <h3 className="progress-title">Notebook Progress</h3>
        <div className="progress-xp">
          <span className="xp-icon">⚡</span>
          {topicXP > 0 ? `+${topicXP} XP this topic` : '0 XP earned yet'}
        </div>
      </div>

      {/* Question grid */}
      <div className="progress-grid">
        {questions.map((q) => {
          const state = questionStates[q.id];
          const isCompleted = state?.completed;
          const isReview = state?.needsReview && !isCompleted;
          const isAttempted = (state?.attempts || 0) > 0;

          let statusClass = 'q-untouched';
          let statusIcon = '○';
          if (isCompleted) { statusClass = 'q-complete'; statusIcon = '✓'; }
          else if (isReview) { statusClass = 'q-review'; statusIcon = '!'; }
          else if (isAttempted) { statusClass = 'q-attempted'; statusIcon = '◑'; }

          return (
            <div key={q.id} className={`progress-dot ${statusClass}`} title={q.title}>
              <span className="progress-dot-icon">{statusIcon}</span>
              <span className="progress-dot-label">Q{q.index}</span>
            </div>
          );
        })}
      </div>

      {/* Score bar */}
      <div className="progress-score-row">
        <span className="progress-score-text">
          {completed.length}/{questions.length} correct
          {passing && ' · Topic unlocked! ✓'}
          {!passing && completed.length > 0 && ` · Need ${passThreshold - completed.length} more to unlock next`}
        </span>
        <div className="progress-score-bar">
          <div
            className="progress-score-fill"
            style={{ width: `${(completed.length / questions.length) * 100}%` }}
          />
          <div
            className="progress-threshold-marker"
            style={{ left: `${(passThreshold / questions.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Encouragement */}
      <p className="progress-encouragement">
        {completed.length === 0 && '🚀 Run the Setup cell above and start solving!'}
        {completed.length > 0 && completed.length < passThreshold && `👏 Great start! ${passThreshold - completed.length} more to unlock the next topic.`}
        {passing && completed.length < questions.length && '🎯 Topic passed! Keep going for bonus XP.'}
        {completed.length === questions.length && '🏆 Perfect score! All questions complete.'}
      </p>
    </div>
  );
}

