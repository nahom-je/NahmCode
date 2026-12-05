/**
 * CodeCell.jsx
 *
 * An interactive Python code cell — the core unit of the notebook experience.
 *
 * Handles:
 *   - Editable code via CodeMirror
 *   - Run button (executes code, shows stdout/stderr)
 *   - Ctrl/Cmd+Enter shortcut
 *   - Detection of q.check(), q.hint(), q.solution() calls
 *   - Routing those calls to the appropriate question object
 *   - Inline feedback, hint, and solution display below the cell
 */

import React, { useState, useCallback, useRef } from 'react';
import CodeEditor from '../editor/CodeEditor.jsx';
import OutputCell from './OutputCell.jsx';
import QuestionFeedback from '../questions/QuestionFeedback.jsx';
import HintCell from './HintCell.jsx';
import SolutionCell from './SolutionCell.jsx';

// ─── Detect what action the code is calling ────────────────────────────────

function detectCellIntent(code) {
  const lines = code
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));

  for (const line of lines) {
    // q0.check() / q1.check() etc.
    const checkMatch = line.match(/^(q\d+)\.check\(\s*\)$/);
    if (checkMatch) return { action: 'check', varName: checkMatch[1] };

    // q0.hint()
    const hintMatch = line.match(/^(q\d+)\.hint\(\s*\)$/);
    if (hintMatch) return { action: 'hint', varName: hintMatch[1] };

    // q0.solution()
    const solutionMatch = line.match(/^(q\d+)\.solution\(\s*\)$/);
    if (solutionMatch) return { action: 'solution', varName: solutionMatch[1] };
  }

  return { action: 'run', varName: null };
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function CodeCell({
  initialCode = '',
  questionObjects = {},  // { q0: QuestionObj, q1: QuestionObj, ... }
  onRun,                 // async (code) => { stdout, stderr, error }
  isRunning = false,
  cellId,                // unique ID for this cell
  readOnly = false,
  label = null,          // Optional label like "In [1]:"
}) {
  const [code, setCode] = useState(initialCode);
  const [output, setOutput] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [hintState, setHintState] = useState({ level: 0, hints: [] });
  const [solution, setSolution] = useState(null);
  const [cellRunning, setCellRunning] = useState(false);
  const [executionCount, setExecutionCount] = useState(null);
  const execCountRef = useRef(0);

  const handleRun = useCallback(async () => {
    if (cellRunning) return;

    const intent = detectCellIntent(code);
    setCellRunning(true);
    setOutput(null);
    setFeedback(null);

    try {
      // ── q.check() ──────────────────────────────────────────────────────
      if (intent.action === 'check') {
        const qObj = questionObjects[intent.varName];
        if (!qObj) {
          setOutput({
            error: `NameError: name '${intent.varName}' is not defined.\nMake sure you ran the setup cell first.`,
          });
          return;
        }

        // Run the user's actual code first (the answer code, not the check cell)
        // We need the user's code from the question cell — for now, we use the
        // check cell's own code as a passthrough. Stage 2 uses the persistent Python env.
        const result = qObj.check(code);
        setFeedback(result);
        execCountRef.current += 1;
        setExecutionCount(execCountRef.current);
        return;
      }

      // ── q.hint() ───────────────────────────────────────────────────────
      if (intent.action === 'hint') {
        const qObj = questionObjects[intent.varName];
        if (!qObj) {
          setOutput({ error: `NameError: '${intent.varName}' is not defined.` });
          return;
        }
        const hintResult = qObj.hint();
        setHintState({
          level: hintResult.level,
          hints: qObj.def.hints || [],
        });
        execCountRef.current += 1;
        setExecutionCount(execCountRef.current);
        return;
      }

      // ── q.solution() ───────────────────────────────────────────────────
      if (intent.action === 'solution') {
        const qObj = questionObjects[intent.varName];
        if (!qObj) {
          setOutput({ error: `NameError: '${intent.varName}' is not defined.` });
          return;
        }
        const sol = qObj.solution();
        setSolution(sol);
        execCountRef.current += 1;
        setExecutionCount(execCountRef.current);
        return;
      }

      // ── Regular code execution ──────────────────────────────────────────
      if (onRun) {
        const result = await onRun(code);
        execCountRef.current += 1;
        setExecutionCount(execCountRef.current);
        if (result.stdout || result.error || result.stderr) {
          setOutput(result);
        } else {
          setOutput({ empty: true });
        }
      }
    } finally {
      setCellRunning(false);
    }
  }, [code, questionObjects, onRun, cellRunning]);

  const running = isRunning || cellRunning;

  return (
    <div className="notebook-cell code-cell" id={cellId}>
      {/* Cell header bar */}
      <div className="cell-header">
        <div className="cell-type-indicator code-indicator">
          <span className="cell-type-dot" />
          <span>Python</span>
        </div>
        <div className="cell-run-info">
          {executionCount !== null && (
            <span className="execution-count">In [{executionCount}]</span>
          )}
          {running && (
            <span className="cell-running-badge">
              <span className="running-spinner" />
              Running…
            </span>
          )}
        </div>
      </div>

      {/* Code editor */}
      <div className="cell-editor">
        <CodeEditor
          value={code}
          onChange={readOnly ? undefined : setCode}
          onRun={handleRun}
          isRunning={running}
          readOnly={readOnly}
        />
      </div>

      {/* Run button */}
      {!readOnly && (
        <div className="cell-actions">
          <button
            className="run-btn"
            onClick={handleRun}
            disabled={running}
            aria-label="Run code cell"
          >
            {running ? (
              <>
                <span className="run-spinner" />
                Running
              </>
            ) : (
              <>
                <RunIcon />
                Run
              </>
            )}
          </button>
          <span className="shortcut-hint">
            {navigator.platform?.toUpperCase().includes('MAC') ? '⌘' : 'Ctrl'}+Enter
          </span>
        </div>
      )}

      {/* Output — always immediately below the cell */}
      <OutputCell output={output} />
      <QuestionFeedback result={feedback} />
      <HintCell hints={hintState.hints} currentLevel={hintState.level} />
      <SolutionCell solution={solution} locked={solution?.locked} />
    </div>
  );
}

function RunIcon() {
  return (
    <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor" aria-hidden="true">
      <path d="M1 1.5v11l10-5.5L1 1.5z" />
    </svg>
  );
}

