/**
 * pyodide.worker.js  —  Stage 2
 *
 * Classic Web Worker (IIFE format) hosting a single, persistent Pyodide instance.
 * Uses importScripts() to load Pyodide from CDN.
 *
 * ── Message protocol ────────────────────────────────────────────────────────
 *
 * IN  { type: 'init' }
 *   → Boot Pyodide, install pyquest stub, reply { type: 'ready' }
 *
 * IN  { type: 'exec', id, code, questionVarNames }
 *   → Execute code string in the persistent Python namespace
 *   → Reply { type: 'result', id, stdout, stderr, error, variables }
 *     where `variables` is a JSON object of user-defined Python variables
 *
 * IN  { type: 'exec_tests', id, questionDef, userCode }
 *   → Run function-based test cases inside Python
 *   → Reply { type: 'test_result', id, results }
 *
 * IN  { type: 'reset' }
 *   → Clear user-defined names from the Python namespace
 *   → Reply { type: 'reset_done' }
 *
 * OUT { type: 'ready' }
 * OUT { type: 'result', id, stdout, stderr, error, variables }
 * OUT { type: 'test_result', id, results }
 * OUT { type: 'reset_done' }
 * OUT { type: 'error', message }
 */

/* eslint-disable no-undef */

const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.0/full/';
const PYODIDE_CDN = `${PYODIDE_INDEX_URL}pyodide.js`;

let pyodide = null;
let pyodideReady = false;

// ── stdout / stderr capture ───────────────────────────────────────────────────

let stdoutBuf = '';
let stderrBuf = '';

// ── Variable extraction helper (installed once at init) ───────────────────────

const VAR_EXTRACTOR_CODE = `
import json as _json
import sys as _sys

def _nohmcode_extract_vars():
    """
    Extract user-defined variables from the global namespace.
    Returns a JSON string of { varName: value } for primitive types.
    """
    _SKIP = {
        '__builtins__', '__name__', '__doc__', '__package__',
        '__loader__', '__spec__', '__annotations__', '__cached__',
        '_nohmcode_extract_vars', '_nohmcode_run_tests',
        '_json', '_sys', '_SKIP',
    }
    _result = {}
    for _k, _v in list(globals().items()):
        if _k in _SKIP or _k.startswith('_'):
            continue
        # Only serialise primitive + simple collection types
        try:
            if isinstance(_v, bool):
                _result[_k] = bool(_v)
            elif isinstance(_v, int):
                _result[_k] = int(_v)
            elif isinstance(_v, float):
                _result[_k] = float(_v)
            elif isinstance(_v, str):
                _result[_k] = str(_v)
            elif _v is None:
                _result[_k] = None
            elif isinstance(_v, (list, tuple)):
                _result[_k] = list(_v)
            elif isinstance(_v, dict):
                _result[_k] = {str(kk): vv for kk, vv in _v.items()}
        except Exception:
            pass
    return _json.dumps(_result)


def _nohmcode_run_tests(fn_name, test_cases_json):
    """
    Run function-based test cases inside Python.
    test_cases_json: JSON string of [ [args_list, expected], ... ]
    Returns JSON string of { passed, results: [{input, expected, got, passed}] }
    """
    test_cases = _json.loads(test_cases_json)
    fn = globals().get(fn_name)
    if fn is None:
        return _json.dumps({
            'passed': False,
            'error': f'Function {fn_name!r} not found in scope.'
        })
    
    results = []
    all_passed = True
    for args, expected in test_cases:
        try:
            got = fn(*args)
            # Convert to Python native to allow JSON serialisation
            if hasattr(got, 'item'):  # numpy scalar
                got = got.item()
            passed = (got == expected)
            if not passed:
                all_passed = False
            results.append({'input': args, 'expected': expected, 'got': got, 'passed': passed})
        except Exception as e:
            all_passed = False
            results.append({'input': args, 'expected': expected, 'got': None, 'passed': False, 'error': str(e)})
    
    return _json.dumps({'passed': all_passed, 'results': results})
`;

// ── pyquest module source ─────────────────────────────────────────────────────

const PYQUEST_SOURCE = `
import sys as _sys

class _QuestionProxy:
    """Lightweight Python proxy for a question object.
    The actual check/hint/solution logic runs in JavaScript."""

    def __init__(self, var_name):
        self.var_name = var_name
        self._hint_level = 0
        self._checked = False

    def check(self):
        print(f"[pyquest] Checking {self.var_name} — JavaScript will validate your answer...")
        self._checked = True

    def hint(self):
        self._hint_level += 1
        print(f"[pyquest] Revealing hint {self._hint_level} for {self.var_name}...")

    def solution(self):
        if not self._checked:
            print(f"[pyquest] Attempt {self.var_name}.check() first before viewing the solution.")
        else:
            print(f"[pyquest] Loading solution for {self.var_name}...")

    def __repr__(self):
        return f"<Question '{self.var_name}'>"


class _Binder:
    def __init__(self, var_names):
        self._var_names = var_names

    def bind(self, globs):
        for name in self._var_names:
            globs[name] = _QuestionProxy(name)
        print("Setup complete! You're ready to start question 0.")
        return self


class _PyquestModule:
    def __init__(self, var_names):
        self.binder = _Binder(var_names)

    def __repr__(self):
        return "<module 'pyquest' (NohmCode built-in)>"


def _install_pyquest(var_names_json):
    import json as _json
    var_names = _json.loads(var_names_json)
    mod = _PyquestModule(var_names)
    _sys.modules['pyquest'] = mod
    return "ok"
`;

// ── Boot ─────────────────────────────────────────────────────────────────────

async function initPyodide() {
  try {
    importScripts(PYODIDE_CDN);

    pyodide = await loadPyodide({
      indexURL: PYODIDE_INDEX_URL,
      stdout: (text) => { stdoutBuf += text + '\n'; },
      stderr: (text) => { stderrBuf += text + '\n'; },
    });

    // Install helper functions into the Python namespace
    await pyodide.runPythonAsync(VAR_EXTRACTOR_CODE);
    await pyodide.runPythonAsync(PYQUEST_SOURCE);

    pyodideReady = true;
    self.postMessage({ type: 'ready' });
  } catch (err) {
    self.postMessage({
      type: 'error',
      message: `Failed to load Python runtime: ${err.message || String(err)}`,
    });
  }
}

// ── Execute code ──────────────────────────────────────────────────────────────

async function execCode(id, code, questionVarNames = []) {
  if (!pyodideReady) {
    self.postMessage({ type: 'result', id, stdout: '', stderr: '', error: 'Python not ready.', variables: {} });
    return;
  }

  stdoutBuf = '';
  stderrBuf = '';

  try {
    // If the code imports pyquest, install it with the correct var names first
    if (code.includes('from pyquest import') || code.includes('import pyquest')) {
      const varNamesJson = JSON.stringify(questionVarNames);
      await pyodide.runPythonAsync(`_install_pyquest('${varNamesJson}')`);
    }

    // Execute the student's code
    await pyodide.runPythonAsync(code);

    // Extract user-defined variables as JSON
    let variables = {};
    try {
      const varJson = await pyodide.runPythonAsync('_nohmcode_extract_vars()');
      variables = JSON.parse(varJson);
    } catch (_) { /* non-critical */ }

    self.postMessage({
      type: 'result',
      id,
      stdout: stdoutBuf.trimEnd(),
      stderr: '',
      error: null,
      variables,
    });
  } catch (err) {
    // Format Python traceback cleanly
    const errorMsg = formatPythonError(err.message || String(err));
    self.postMessage({
      type: 'result',
      id,
      stdout: stdoutBuf.trimEnd(),
      stderr: '',
      error: errorMsg,
      variables: {},
    });
  }
}

// ── Run function tests inside Python ─────────────────────────────────────────

async function execTests(id, functionName, testCases) {
  if (!pyodideReady) {
    self.postMessage({ type: 'test_result', id, results: null, error: 'Python not ready.' });
    return;
  }

  stdoutBuf = '';

  try {
    const testCasesJson = JSON.stringify(testCases);
    const escaped = testCasesJson.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const resultJson = await pyodide.runPythonAsync(
      `_nohmcode_run_tests('${functionName}', '${escaped}')`
    );
    const parsed = JSON.parse(resultJson);
    self.postMessage({ type: 'test_result', id, ...parsed });
  } catch (err) {
    self.postMessage({
      type: 'test_result', id,
      passed: false,
      error: formatPythonError(err.message || String(err)),
      results: [],
    });
  }
}

// ── Reset Python namespace ────────────────────────────────────────────────────

async function resetNamespace() {
  if (!pyodideReady) return;
  try {
    await pyodide.runPythonAsync(`
_keep = {name for name in dir(__builtins__) if not name.startswith('__')}
_keep |= {'__builtins__', '__name__', '__doc__', '_nohmcode_extract_vars',
           '_nohmcode_run_tests', '_install_pyquest', '_json', '_sys'}
for _k in list(globals().keys()):
    if _k not in _keep and not _k.startswith('_'):
        del globals()[_k]
`);
    self.postMessage({ type: 'reset_done' });
  } catch (e) {
    self.postMessage({ type: 'error', message: `Reset failed: ${e.message}` });
  }
}

// ── Error formatter ───────────────────────────────────────────────────────────

function formatPythonError(msg) {
  if (!msg) return 'Unknown error';
  // Strip Pyodide-internal stack frames, keep Python traceback
  const lines = msg.split('\n');
  const start = lines.findIndex(
    (l) => l.trim().startsWith('Traceback') || l.trim().startsWith('PythonError')
  );
  if (start >= 0) return lines.slice(start).join('\n');
  return msg;
}

// ── Message handler ───────────────────────────────────────────────────────────

self.onmessage = async (event) => {
  const { type, id, code, questionVarNames, functionName, testCases } = event.data;

  switch (type) {
    case 'init':
      await initPyodide();
      break;
    case 'exec':
      await execCode(id, code, questionVarNames || []);
      break;
    case 'exec_tests':
      await execTests(id, functionName, testCases || []);
      break;
    case 'reset':
      await resetNamespace();
      break;
    default:
      self.postMessage({ type: 'error', message: `Unknown message type: ${type}` });
  }
};
