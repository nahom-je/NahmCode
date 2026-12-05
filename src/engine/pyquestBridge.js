/**
 * pyquestBridge.js  —  Stage 2
 *
 * Creates JS question objects (q0, q1, …) that validate student answers
 * using real Python variable values extracted from the Pyodide worker.
 *
 * API (same contract as Stage 1):
 *   qn.check(userCode, variables?, pyTestResult?)
 *   qn.hint()
 *   qn.solution()
 *   qn.getState()
 *   qn.reset()
 */

import { runTests } from './testRunner.js';

// ── XP table ─────────────────────────────────────────────────────────────────

function calcXP(state) {
  if (state.solutionSeen) {
    return Math.max(0, 5 - state.hintsUsed * 2);
  }
  if (state.attempts === 1 && state.hintsUsed === 0) return 20;   // Perfect
  return Math.max(0, 10 - state.hintsUsed * 2);                   // With hints
}

// ── createQuestion ────────────────────────────────────────────────────────────

export function createQuestion(questionDef) {
  const state = {
    attempts:           0,
    hintsUsed:          0,
    completed:          false,
    solutionSeen:       false,
    xpEarned:           0,
    needsReview:        false,
    firstAttemptCorrect:false,
    lastResult:         null,
  };

  const hints = questionDef.hints || [];

  // ── check() ─────────────────────────────────────────────────────────────────

  /**
   * @param {string}      userCode     - Student's source code
   * @param {Object|null} variables    - Real Python variables from worker
   * @param {Object|null} pyTestResult - Function test results from execTests()
   */
  function check(userCode, variables = null, pyTestResult = null) {
    state.attempts += 1;
    const result = runTests(questionDef, userCode, variables, pyTestResult);

    if (result.correct) {
      const wasAlreadyDone = state.completed;
      if (!wasAlreadyDone) {
        const xp = calcXP(state);
        state.xpEarned += xp;
        state.completed = true;
        state.firstAttemptCorrect =
          state.attempts === 1 && state.hintsUsed === 0 && !state.solutionSeen;
        state.lastResult = result;

        return {
          correct: true,
          message: state.firstAttemptCorrect
            ? '✅ Correct! Perfect first attempt!'
            : '✅ Correct! Great work.',
          detail: 'All test cases passed.',
          xp,
          xpLabel: xp > 0 ? `+${xp} XP` : null,
          tests: result.tests,
          firstAttempt: state.firstAttemptCorrect,
        };
      }
      // Already completed — acknowledge without extra XP
      return {
        correct: true,
        message: '✅ Still correct! Already marked complete.',
        detail: 'All test cases passed.',
        xp: 0, xpLabel: null,
        tests: result.tests,
        firstAttempt: false,
      };
    }

    // Incorrect
    state.needsReview = true;
    state.lastResult = result;
    return {
      correct: false,
      message: '❌ Not quite!',
      detail: result.failureMessage || 'Check your logic and try again.',
      xp: 0, xpLabel: null,
      tests: result.tests,
    };
  }

  // ── hint() ──────────────────────────────────────────────────────────────────

  function hint() {
    if (!hints.length) return { level: 0, text: 'No hints available.', totalHints: 0, isLast: true };
    const idx = Math.min(state.hintsUsed, hints.length - 1);
    if (state.hintsUsed < hints.length) state.hintsUsed += 1;
    return {
      level:      state.hintsUsed,
      text:       hints[idx],
      totalHints: hints.length,
      isLast:     state.hintsUsed >= hints.length,
    };
  }

  // ── solution() ───────────────────────────────────────────────────────────────

  function solution() {
    if (state.attempts === 0) {
      return {
        locked: true,
        message: 'Try the question first — call q.check() at least once before viewing the solution.',
        code: null, explanation: null,
      };
    }
    state.solutionSeen = true;
    if (!state.completed) state.needsReview = true;
    return {
      locked: false,
      code: questionDef.solution || '',
      explanation: questionDef.explanation || '',
    };
  }

  function getState() { return { ...state }; }

  function reset() {
    Object.assign(state, {
      attempts: 0, hintsUsed: 0, completed: false,
      solutionSeen: false, xpEarned: 0, needsReview: false,
      firstAttemptCorrect: false, lastResult: null,
    });
  }

  return { id: questionDef.id, varName: questionDef.varName, def: questionDef, check, hint, solution, getState, reset };
}

// ── bindQuestions ─────────────────────────────────────────────────────────────

export function bindQuestions(questions) {
  const bound = {};
  for (const qDef of questions) bound[qDef.varName] = createQuestion(qDef);
  return bound;
}
