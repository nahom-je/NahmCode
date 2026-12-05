/**
 * Notebook.jsx  —  Stage 2 (complete)
 *
 * Full Kaggle-style interactive notebook using real Pyodide execution.
 *
 * Data flow:
 *   student types code  →  Run button  →  executeCell(code)
 *                       ←  { stdout, stderr, error, variables }
 *   student clicks Check →  handleCheck()
 *     → re-runs answer code to get fresh variables
 *     → q.check(code, variables, pyTestResult?)
 *     ← { correct, message, xpLabel, tests }
 *   student clicks Hint → q.hint() → show next hint level
 *   student clicks Solution → q.solution() → show or lock
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CodeEditor from '../editor/CodeEditor.jsx';
import { bindQuestions } from '../../engine/pyquestBridge.js';
import { usePyodide, PYODIDE_STATUS } from '../../hooks/usePyodide.js';
import { useProgressContext } from '../../context/ProgressContext.jsx';
import NotebookProgress from './NotebookProgress.jsx';
import PyodideLoader from './PyodideLoader.jsx';

const STAGE_LABELS = { warmup: 'Warm-up', core: 'Core', stretch: 'Stretch', trap: 'Trap' };

function DifficultyDots({ level }) {
  return (
    <span className="difficulty-badge" title={`Difficulty ${level}/3`}>
      {'●'.repeat(level)}{'○'.repeat(Math.max(0, 3 - level))}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

export default function Notebook({ topic }) {
  const { status, isReady, loadError, initialize, executeCell, runSetup, execTests, resetNamespace }
    = usePyodide();
  const { progress, updateQuestionState } = useProgressContext();

  const questionObjects = useMemo(
    () => bindQuestions(topic.questions),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topic.id]
  );

  // Store the most recent Python variable values per question
  // so check() gets real values not just regex-parsed strings
  const lastVariablesRef = useRef({});

  const varNames = useMemo(() => topic.questions.map((q) => q.varName), [topic.questions]);

  // ── Setup state ──
  const [setupOutput,  setSetupOutput]  = useState(null);
  const [setupRunning, setSetupRunning] = useState(false);
  const [setupDone,    setSetupDone]    = useState(false);

  // ── Per-question state ──
  const [questionCodes, setQuestionCodes] = useState(() =>
    Object.fromEntries(topic.questions.map((q) => [q.id, q.starter || '']))
  );
  const [feedbacks,   setFeedbacks]   = useState({});
  const [hintStates,  setHintStates]  = useState({});
  const [solutions,   setSolutions]   = useState({});
  const [runOutputs,  setRunOutputs]  = useState({});
  const [cellRunning, setCellRunning] = useState({});  // { [questionId]: boolean }

  useEffect(() => { initialize(); }, [initialize]);

  // ── Setup ─────────────────────────────────────────────────────────────────

  const handleRunSetup = useCallback(async () => {
    if (!isReady) return;
    setSetupRunning(true);
    const result = await runSetup(topic.setupOutput, varNames);
    setSetupOutput(result);
    setSetupDone(true);
    setSetupRunning(false);
  }, [isReady, runSetup, topic.setupOutput, varNames]);

  // ── Run answer cell ────────────────────────────────────────────────────────

  const handleRunAnswer = useCallback(async (questionId) => {
    if (!isReady) return;
    setCellRunning((p) => ({ ...p, [questionId]: true }));

    const code = questionCodes[questionId] || '';
    const result = await executeCell(code, varNames);

    // Store variables for this question's check()
    if (result.variables) lastVariablesRef.current[questionId] = result.variables;

    setRunOutputs((p) => ({ ...p, [questionId]: result }));
    setCellRunning((p) => ({ ...p, [questionId]: false }));
  }, [isReady, executeCell, questionCodes, varNames]);

  // ── Check ─────────────────────────────────────────────────────────────────

  const handleCheck = useCallback(async (questionId, varName) => {
    const qObj = questionObjects[varName];
    if (!qObj) return;

    const userCode = questionCodes[questionId] || '';
    const questionDef = qObj.def;

    // Re-execute answer code to get fresh variables
    let variables = lastVariablesRef.current[questionId] || null;
    let pyTestResult = null;

    if (isReady) {
      setCellRunning((p) => ({ ...p, [`check_${questionId}`]: true }));

      if (questionDef.validationType === 'function' && questionDef.tests?.length) {
        // Run answer code first, then run tests in Python
        const execResult = await executeCell(userCode, varNames);
        variables = execResult.variables || variables;
        lastVariablesRef.current[questionId] = variables;

        if (!execResult.error) {
          pyTestResult = await execTests(questionDef.functionName, questionDef.tests);
        }
      } else {
        // Run answer code to get fresh variables
        const execResult = await executeCell(userCode, varNames);
        variables = execResult.variables || variables;
        lastVariablesRef.current[questionId] = variables;
      }

      setCellRunning((p) => ({ ...p, [`check_${questionId}`]: false }));
    }

    const result = qObj.check(userCode, variables, pyTestResult);
    setFeedbacks((p) => ({ ...p, [questionId]: result }));
    updateQuestionState(questionId, qObj.getState());
  }, [questionObjects, questionCodes, isReady, executeCell, execTests, varNames, updateQuestionState]);

  // ── Hint ──────────────────────────────────────────────────────────────────

  const handleHint = useCallback((questionId, varName) => {
    const qObj = questionObjects[varName];
    if (!qObj) return;
    qObj.hint();
    setHintStates((p) => ({
      ...p,
      [questionId]: { level: qObj.getState().hintsUsed, hints: qObj.def.hints || [] },
    }));
    updateQuestionState(questionId, qObj.getState());
  }, [questionObjects, updateQuestionState]);

  // ── Solution ──────────────────────────────────────────────────────────────

  const handleSolution = useCallback((questionId, varName) => {
    const qObj = questionObjects[varName];
    if (!qObj) return;
    const sol = qObj.solution();
    setSolutions((p) => ({ ...p, [questionId]: sol }));
    updateQuestionState(questionId, qObj.getState());
  }, [questionObjects, updateQuestionState]);

  // ── Derived ───────────────────────────────────────────────────────────────

  const completedCount = topic.questions.filter(
    (q) => progress.questionStates[q.id]?.completed
  ).length;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="notebook-container">

      {status === PYODIDE_STATUS.LOADING && <PyodideLoader />}
      {status === PYODIDE_STATUS.ERROR && loadError && (
        <div className="pyodide-error-banner" role="alert">
          ⚠ {loadError}
          <button onClick={() => { initialize(); }} className="retry-btn">Retry</button>
        </div>
      )}

      {/* ── Header ── */}
      <header className="notebook-header">
        <div className="notebook-header-inner">
          <nav className="notebook-breadcrumb" aria-label="Breadcrumb">
            <a href="/" className="notebook-logo-link">
              <img src="/nohmcode-logo.jpg" alt="NohmCode" className="notebook-header-logo" />
            </a>
            <span className="breadcrumb-sep" aria-hidden="true">›</span>
            <span>Level {topic.level || 1}</span>
            <span className="breadcrumb-sep" aria-hidden="true">›</span>
            <span className="breadcrumb-current">{topic.title}</span>
          </nav>
          <div className="notebook-meta">
            <PythonStatusPill status={status} />
            <span className="question-count">{completedCount}/{topic.questions.length} done</span>
            <div className="xp-display">
              <span className="xp-icon" aria-hidden="true">⚡</span>
              {progress.totalXP} XP
            </div>
          </div>
        </div>
        <div className="notebook-progress-bar"
          role="progressbar"
          aria-valuenow={completedCount}
          aria-valuemax={topic.questions.length}
        >
          <div className="notebook-progress-fill"
            style={{ width: `${(completedCount / topic.questions.length) * 100}%` }}
          />
        </div>
      </header>

      {/* ── Body ── */}
      <main className="notebook-body">

        {/* Intro */}
        <div className="notebook-cell markdown-cell">
          <div className="cell-type-indicator markdown-indicator"><span>Markdown</span></div>
          <div className="markdown-content prose">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{topic.intro}</ReactMarkdown>
          </div>
        </div>

        {/* Setup */}
        <SetupCell
          code={topic.setupCode}
          output={setupOutput}
          running={setupRunning}
          done={setupDone}
          pyReady={isReady}
          onRun={handleRunSetup}
        />

        <div className="notebook-section-divider" role="separator"><span>Exercises</span></div>

        {/* Questions */}
        {topic.questions.map((q) => (
          <QuestionSection
            key={q.id}
            question={q}
            code={questionCodes[q.id]}
            onCodeChange={(c) => setQuestionCodes((p) => ({ ...p, [q.id]: c }))}
            feedback={feedbacks[q.id]}
            hintState={hintStates[q.id]}
            solution={solutions[q.id]}
            runOutput={runOutputs[q.id]}
            answerRunning={!!cellRunning[q.id]}
            checkRunning={!!cellRunning[`check_${q.id}`]}
            onRun={() => handleRunAnswer(q.id)}
            onCheck={() => handleCheck(q.id, q.varName)}
            onHint={() => handleHint(q.id, q.varName)}
            onSolution={() => handleSolution(q.id, q.varName)}
            isCompleted={!!progress.questionStates[q.id]?.completed}
            pyReady={isReady}
            setupDone={setupDone}
          />
        ))}

        {/* Progress */}
        <NotebookProgress
          questions={topic.questions}
          questionStates={progress.questionStates}
          totalXP={progress.totalXP}
        />

      </main>
    </div>
  );
}

// ─── Python Status Pill ───────────────────────────────────────────────────────

function PythonStatusPill({ status }) {
  const cfg = {
    [PYODIDE_STATUS.IDLE]:    { label: 'Python',             cls: 'pill-idle' },
    [PYODIDE_STATUS.LOADING]: { label: '⟳ Loading Python…', cls: 'pill-loading' },
    [PYODIDE_STATUS.READY]:   { label: '● Python ready',     cls: 'pill-ready' },
    [PYODIDE_STATUS.RUNNING]: { label: '▶ Running…',         cls: 'pill-running' },
    [PYODIDE_STATUS.ERROR]:   { label: '⚠ Python error',     cls: 'pill-error' },
  }[status] || { label: 'Python', cls: 'pill-idle' };

  return <span className={`python-status-pill ${cfg.cls}`}>{cfg.label}</span>;
}

// ─── Setup Cell ───────────────────────────────────────────────────────────────

function SetupCell({ code, output, running, done, pyReady, onRun }) {
  return (
    <div className="notebook-cell code-cell setup-cell">
      <div className="cell-header">
        <div className="cell-type-indicator code-indicator">
          <span className="cell-type-dot" aria-hidden="true" />
          <span>Setup</span>
        </div>
        {done && <span className="setup-done-badge">✓ Ready</span>}
      </div>

      <div className="cell-editor">
        <pre className="setup-code-display">{code}</pre>
      </div>

      <div className="cell-actions">
        <button
          className="run-btn run-btn-setup"
          onClick={onRun}
          disabled={running || done || !pyReady}
        >
          {running
            ? <><Spinner />Initializing…</>
            : done ? '✓ Setup Complete'
            : !pyReady ? <><Spinner />Waiting for Python…</>
            : <><RunIcon />Run Setup</>}
        </button>
        {!done && pyReady  && <span className="setup-hint">Run this cell first.</span>}
        {!done && !pyReady && <span className="setup-hint">Python is loading…</span>}
      </div>

      {output && (
        <div className={`output-cell ${output.error ? 'output-error' : 'output-success'}`}>
          <div className="output-label">{output.error ? '⚠ Error' : '● Output'}</div>
          <div className="output-content">
            {output.stdout && <pre className="output-stdout">{output.stdout}</pre>}
            {output.error  && <pre className="output-stderr">{output.error}</pre>}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Question Section ─────────────────────────────────────────────────────────

function QuestionSection({
  question, code, onCodeChange,
  feedback, hintState, solution, runOutput,
  answerRunning, checkRunning,
  onRun, onCheck, onHint, onSolution,
  isCompleted, pyReady, setupDone,
}) {
  const [hintRunning, setHintRunning] = useState(false);
  const [solRunning,  setSolRunning]  = useState(false);

  const canAct = pyReady && setupDone;

  return (
    <section
      className={`question-section ${isCompleted ? 'question-completed' : ''}`}
      aria-label={`Question ${question.index}: ${question.title}`}
    >
      {/* Description */}
      <div className="notebook-cell markdown-cell question-markdown">
        <div className="cell-header">
          <div className="cell-type-indicator markdown-indicator"><span>Markdown</span></div>
          <div className="question-badges">
            <DifficultyDots level={question.difficulty} />
            <span className="stage-badge">{STAGE_LABELS[question.stage] || question.stage}</span>
            <span className="type-badge">{question.type}</span>
            {isCompleted && <span className="completed-badge">✓ Complete</span>}
          </div>
        </div>
        <div className="markdown-content prose">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{question.description}</ReactMarkdown>
        </div>
      </div>

      {/* Answer editor */}
      <div className={`notebook-cell code-cell answer-cell ${isCompleted ? 'answer-cell-complete' : ''}`}>
        <div className="cell-header">
          <div className="cell-type-indicator code-indicator">
            <span className="cell-type-dot" aria-hidden="true" />
            <span>Python</span>
          </div>
          <span className="cell-label">Your Answer</span>
        </div>
        <div className="cell-editor">
          <CodeEditor value={code} onChange={onCodeChange} onRun={onRun} isRunning={answerRunning} />
        </div>
        <div className="cell-actions">
          <button className="run-btn" onClick={onRun} disabled={answerRunning || !canAct}>
            {answerRunning ? <><Spinner />Running…</> : <><RunIcon />Run</>}
          </button>
          <span className="shortcut-hint">Ctrl+Enter</span>
          {!pyReady   && <span className="setup-warning">⟳ Python loading…</span>}
          {pyReady && !setupDone && <span className="setup-warning">↑ Run Setup first</span>}
        </div>
        <RunOutput output={runOutput} />
      </div>

      {/* Action cells */}
      <div className="action-cells" role="group" aria-label="Question actions">

        <ActionCell
          code={`${question.varName}.check()`}
          buttonLabel="Check"
          buttonColor="check"
          onClick={onCheck}
          isRunning={checkRunning}
          disabled={!canAct}
        />
        {feedback && <FeedbackOutput feedback={feedback} />}

        <ActionCell
          code={`${question.varName}.hint()`}
          buttonLabel="Hint"
          buttonColor="hint"
          onClick={async () => { setHintRunning(true); onHint(); setHintRunning(false); }}
          isRunning={hintRunning}
          disabled={!canAct}
        />
        {hintState?.level > 0 && (
          <HintOutput hints={hintState.hints} level={hintState.level} />
        )}

        <ActionCell
          code={`${question.varName}.solution()`}
          buttonLabel="Solution"
          buttonColor="solution"
          onClick={async () => { setSolRunning(true); onSolution(); setSolRunning(false); }}
          isRunning={solRunning}
          disabled={!canAct}
        />
        {solution && <SolutionOutput solution={solution} />}

      </div>
    </section>
  );
}

// ─── Small components ─────────────────────────────────────────────────────────

function RunOutput({ output }) {
  if (!output) return null;
  const hasErr = !!output.error;
  const hasOut = !!output.stdout || hasErr;
  if (!hasOut) return (
    <div className="output-cell output-success">
      <div className="output-label">● Output</div>
      <div className="output-content"><span className="output-empty">No output</span></div>
    </div>
  );
  return (
    <div className={`output-cell ${hasErr ? 'output-error' : 'output-success'}`}>
      <div className="output-label">{hasErr ? '⚠ Error' : '● Output'}</div>
      <div className="output-content">
        {output.stdout && <pre className="output-stdout">{output.stdout}</pre>}
        {output.error  && <pre className="output-stderr">{output.error}</pre>}
      </div>
    </div>
  );
}

function ActionCell({ code, buttonLabel, buttonColor, onClick, isRunning, disabled }) {
  return (
    <div className={`notebook-cell code-cell action-cell action-cell-${buttonColor}`}>
      <div className="cell-header">
        <div className="cell-type-indicator code-indicator">
          <span className="cell-type-dot" aria-hidden="true" /><span>Python</span>
        </div>
      </div>
      <div className="action-cell-body">
        <pre className="action-code-display">{code}</pre>
        <button
          className={`action-btn action-btn-${buttonColor}`}
          onClick={onClick}
          disabled={isRunning || disabled}
          aria-label={buttonLabel}
        >
          {isRunning ? <><Spinner />{buttonLabel}…</> : buttonLabel}
        </button>
      </div>
    </div>
  );
}

function FeedbackOutput({ feedback }) {
  const { correct, message, detail, xpLabel, firstAttempt, tests } = feedback;
  return (
    <div
      className={`output-cell feedback-output ${correct ? 'feedback-correct' : 'feedback-incorrect'}`}
      role="status" aria-live="polite"
    >
      <div className="feedback-header">
        <span>{message}</span>
        {xpLabel && <span className="feedback-xp-pill">{xpLabel}</span>}
      </div>
      {detail && <p className="feedback-detail-text">{detail}</p>}
      {correct && firstAttempt && (
        <div className="feedback-bonus-row">⚡ First-attempt bonus! Full XP earned.</div>
      )}
      {tests?.length > 0 && (
        <div className="feedback-tests-list">
          {tests.map((t, i) => (
            <div key={i} className={`test-row ${t.passed ? 'test-pass' : 'test-fail'}`}>
              <span>{t.passed ? '✓' : '✗'}</span>
              <span>{t.description}</span>
              {!t.passed && t.got !== undefined && <code>got {JSON.stringify(t.got)}</code>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function HintOutput({ hints, level }) {
  return (
    <div className="output-cell hint-output" role="note">
      <div className="hint-output-header">💡 Hint {level} of {hints.length}</div>
      {hints.slice(0, level).map((h, i) => (
        <p key={i} className={`hint-text ${i === level - 1 ? 'hint-latest' : 'hint-previous'}`}>{h}</p>
      ))}
      {level < hints.length
        ? <p className="hint-more">More available — run <code>q.hint()</code> again.</p>
        : <p className="hint-all">All hints shown. Try <code>q.solution()</code> if stuck.</p>}
    </div>
  );
}

function SolutionOutput({ solution }) {
  if (!solution) return null;
  if (solution.locked) {
    return (
      <div className="output-cell solution-locked-output" role="alert">
        🔒 {solution.message}
      </div>
    );
  }
  return (
    <div className="output-cell solution-output">
      <div className="solution-output-header">✨ Solution</div>
      <pre className="solution-code-block">{solution.code}</pre>
      {solution.explanation && (
        <>
          <div className="why-it-works-title">Why it works</div>
          <p className="why-it-works-text">{solution.explanation}</p>
        </>
      )}
    </div>
  );
}

function RunIcon() {
  return (
    <svg width="11" height="13" viewBox="0 0 11 13" fill="currentColor" aria-hidden="true">
      <path d="M0.5 1.5v10l9-5L0.5 1.5z" />
    </svg>
  );
}

function Spinner() {
  return <span className="run-spinner" aria-hidden="true" />;
}
