/**
 * testRunner.js  —  Stage 2
 *
 * Validates student answers using real Python variable values.
 *
 * After each cell execution, the Pyodide worker extracts user-defined
 * variables and sends them back as a plain JS object.
 * This module compares those values against expected values from questions.json.
 *
 * For function questions, results come from `execTests()` which ran
 * the actual function inside Python.
 */

// ── Deep equality (tolerates float rounding) ──────────────────────────────────

export function deepEqual(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) < 1e-9;
  }
  if (a === null && b === null) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => deepEqual(v, b[i]));
  }
  if (typeof a === 'object' && typeof b === 'object' && a !== null && b !== null) {
    const ka = Object.keys(a).sort();
    const kb = Object.keys(b).sort();
    if (JSON.stringify(ka) !== JSON.stringify(kb)) return false;
    return ka.every((k) => deepEqual(a[k], b[k]));
  }
  return a === b;
}

function buildFailMsg(name, expected, got) {
  if (got === undefined) {
    return `Variable \`${name}\` was not found. Did you assign it?`;
  }
  return `Expected \`${name}\` to equal \`${JSON.stringify(expected)}\`, but got \`${JSON.stringify(got)}\`.`;
}

// ── JS fallback variable extractor (when worker variables not available) ──────

function parseLiteral(raw) {
  raw = raw.split('#')[0].trim();
  if (raw === 'True')  return true;
  if (raw === 'False') return false;
  if (raw === 'None')  return null;
  const str = raw.match(/^["'](.*)["']$/s);
  if (str) return str[1];
  const n = Number(raw);
  if (!isNaN(n) && raw !== '') return n;
  try {
    // eslint-disable-next-line no-new-func
    const r = new Function(`"use strict"; return (${raw})`)();
    if (['number','string','boolean'].includes(typeof r) || r === null) return r;
  } catch { /* ignore */ }
  return undefined;
}

function extractFromCode(code, varName) {
  for (const line of code.split('\n').reverse()) {
    const m = line.trim().match(
      new RegExp(`^${varName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*=\\s*(.+)$`)
    );
    if (m) return parseLiteral(m[1].trim());
  }
  return undefined;
}

// ── Main entry ────────────────────────────────────────────────────────────────

/**
 * Run test cases for a question.
 *
 * @param {Object}      questionDef  - From questions.json
 * @param {string}      userCode     - Student's raw code string (fallback)
 * @param {Object|null} variables    - Real Python variables from the worker
 * @param {Object|null} pyTestResult - Python function test result from execTests()
 */
export function runTests(questionDef, userCode, variables = null, pyTestResult = null) {
  switch (questionDef.validationType) {
    case 'variable':
      return checkSingleVar(questionDef, userCode, variables);
    case 'multi_variable':
      return checkMultiVar(questionDef, userCode, variables);
    case 'function':
      return checkFunction(questionDef, userCode, variables, pyTestResult);
    default:
      return checkSingleVar(questionDef, userCode, variables);
  }
}

// ── Single variable ───────────────────────────────────────────────────────────

function checkSingleVar(questionDef, userCode, variables) {
  const { variableName, expectedValue } = questionDef;

  const got = variables && variableName in variables
    ? variables[variableName]
    : extractFromCode(userCode, variableName);

  const passed = deepEqual(got, expectedValue);

  return {
    correct: passed,
    tests: [{
      description: `${variableName} == ${JSON.stringify(expectedValue)}`,
      passed,
      got,
      expected: expectedValue,
    }],
    failureMessage: passed ? null : buildFailMsg(variableName, expectedValue, got),
  };
}

// ── Multi variable ────────────────────────────────────────────────────────────

function checkMultiVar(questionDef, userCode, variables) {
  const tests = [];
  let allPassed = true;
  let firstFail = null;

  for (const { name, expected } of questionDef.variables) {
    const got = variables && name in variables
      ? variables[name]
      : extractFromCode(userCode, name);

    const passed = deepEqual(got, expected);
    if (!passed) { allPassed = false; firstFail = firstFail || buildFailMsg(name, expected, got); }
    tests.push({ description: `${name} == ${JSON.stringify(expected)}`, passed, got, expected });
  }

  return { correct: allPassed, tests, failureMessage: firstFail };
}

// ── Function ──────────────────────────────────────────────────────────────────

function checkFunction(questionDef, userCode, variables, pyTestResult) {
  const { functionName, tests: testCases = [] } = questionDef;

  // Use real Python test results when available
  if (pyTestResult) {
    if (pyTestResult.error && !pyTestResult.results) {
      return {
        correct: false,
        tests: [{ description: pyTestResult.error, passed: false }],
        failureMessage: pyTestResult.error,
      };
    }

    const tests = (pyTestResult.results || []).map((r) => ({
      description: `${functionName}(${JSON.stringify(r.input).slice(1, -1)}) == ${JSON.stringify(r.expected)}`,
      passed: r.passed,
      got: r.got,
      expected: r.expected,
    }));

    return {
      correct: pyTestResult.passed,
      tests,
      failureMessage: pyTestResult.passed ? null
        : tests.find((t) => !t.passed)?.description || 'Test case failed.',
    };
  }

  // Fallback: structural checks on code string
  const hasDef    = userCode.includes(`def ${functionName}`);
  const hasReturn = userCode.includes('return');

  return {
    correct: hasDef && hasReturn,
    tests: [
      { description: `def ${functionName}(...) defined`, passed: hasDef },
      { description: 'Has a return statement', passed: hasReturn },
    ],
    failureMessage: !hasDef
      ? `Define a function named \`${functionName}\`.`
      : 'Add a \`return\` statement.',
  };
}
