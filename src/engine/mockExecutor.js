/**
 * mockExecutor.js
 *
 * ⚠️  STAGE 1 ONLY — Temporary Python execution mock.
 * This module simulates code execution for UI development.
 * It will be replaced entirely by the real Pyodide Web Worker in Stage 2.
 *
 * The contract (input/output shape) is identical to what the real engine will use,
 * so swapping it out requires changing only one import in usePyodide.js.
 */

/**
 * Simulates running a Python code string.
 * Returns an object that mimics the real Pyodide worker response.
 *
 * @param {string} code - Python source code to "execute"
 * @param {Object} [globalVars={}] - Simulated persistent globals (unused in mock)
 * @returns {Promise<{stdout: string, stderr: string, error: string|null, globals: Object}>}
 */
export async function executeCode(code, globalVars = {}) {
  // Simulate a small execution delay for realistic UX feel
  await new Promise((r) => setTimeout(r, 300 + Math.random() * 200));

  // Detect print statements and simulate their output
  const lines = code.split('\n');
  const outputLines = [];
  let error = null;

  for (const line of lines) {
    const trimmed = line.trim();

    // Very naive print() simulation — good enough for mock UX
    const printMatch = trimmed.match(/^print\((.+)\)$/);
    if (printMatch) {
      const arg = printMatch[1].trim();

      // Handle string literals
      const strMatch = arg.match(/^["'](.*)["']$/);
      if (strMatch) {
        outputLines.push(strMatch[1]);
        continue;
      }

      // Handle known setup output
      if (arg.includes('Setup complete')) {
        outputLines.push("Setup complete! You're ready to start question 0.");
        continue;
      }

      outputLines.push(`[mock] ${arg}`);
    }
  }

  return {
    stdout: outputLines.join('\n'),
    stderr: '',
    error,
    globals: globalVars,
  };
}

/**
 * Simulates the setup cell execution with fixed known output.
 */
export async function executeSetup(setupOutput) {
  await new Promise((r) => setTimeout(r, 400));
  return {
    stdout: setupOutput,
    stderr: '',
    error: null,
    globals: {},
  };
}

