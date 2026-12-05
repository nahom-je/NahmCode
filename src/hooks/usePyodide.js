/**
 * usePyodide.js  —  Stage 2 (final)
 *
 * Manages a single persistent Pyodide Web Worker.
 *
 * Execution contract:
 *   executeCell(code, questionVarNames?)
 *     → Promise<{ stdout, stderr, error, variables }>
 *
 *   The `variables` field is a plain JS object of user-defined
 *   Python variables extracted after each cell run.
 *   e.g. { total_slices: 24, greeting: "Hello, Python!" }
 *
 *   execTests(functionName, testCases)
 *     → Promise<{ passed, results, error? }>
 *
 *   runSetup(setupOutput, questionVarNames)
 *     → Promise<{ stdout, stderr, error, variables }>
 */

import { useState, useCallback, useRef, useEffect } from 'react';

export const PYODIDE_STATUS = {
  IDLE:    'idle',
  LOADING: 'loading',
  READY:   'ready',
  RUNNING: 'running',
  ERROR:   'error',
};

const EXEC_TIMEOUT_MS = 8000;    // 8 s before killing worker
let _reqId = 0;
const nextId = () => ++_reqId;

export function usePyodide() {
  const [status, setStatus]       = useState(PYODIDE_STATUS.IDLE);
  const [isReady, setIsReady]     = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const workerRef  = useRef(null);
  const pendingRef = useRef(new Map());   // id → { resolve, reject, timer }
  const initRef    = useRef(false);

  // ── Spawn / respawn the worker ─────────────────────────────────────────────

  const spawnWorker = useCallback(() => {
    if (workerRef.current) workerRef.current.terminate();

    // Classic (IIFE) worker — importScripts() available for Pyodide CDN
    const worker = new Worker(
      new URL('../workers/pyodide.worker.js', import.meta.url),
      { type: 'classic' }
    );

    worker.onmessage = (e) => {
      const { type, id } = e.data;

      if (type === 'ready') {
        setStatus(PYODIDE_STATUS.READY);
        setIsReady(true);
        setLoadError(null);
        return;
      }

      if (type === 'error') {
        setStatus(PYODIDE_STATUS.ERROR);
        setLoadError(e.data.message);
        return;
      }

      if (type === 'reset_done') return;

      // Handle both 'result' and 'test_result'
      if (type === 'result' || type === 'test_result') {
        const pending = pendingRef.current.get(id);
        if (pending) {
          clearTimeout(pending.timer);
          pendingRef.current.delete(id);
          if (pendingRef.current.size === 0) {
            setIsRunning(false);
            setStatus(PYODIDE_STATUS.READY);
          }
          pending.resolve(e.data);
        }
      }
    };

    worker.onerror = (e) => {
      setStatus(PYODIDE_STATUS.ERROR);
      const msg = `Worker error: ${e.message || 'Failed to start Python worker'}`;
      setLoadError(msg);
      initRef.current = false;
      for (const [, p] of pendingRef.current) {
        clearTimeout(p.timer);
        p.reject(new Error(msg));
      }
      pendingRef.current.clear();
      setIsRunning(false);
    };

    workerRef.current = worker;
    return worker;
  }, []);

  // ── Initialize ─────────────────────────────────────────────────────────────

  const initialize = useCallback(async () => {
    if (initRef.current && workerRef.current) return;
    initRef.current = true;
    setStatus(PYODIDE_STATUS.LOADING);
    setLoadError(null);
    setIsReady(false);
    const worker = spawnWorker();
    worker.postMessage({ type: 'init' });
  }, [spawnWorker]);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      initRef.current = false;
    };
  }, []);

  // ── Core send-and-wait ─────────────────────────────────────────────────────

  const sendAndWait = useCallback((message, timeoutMs = EXEC_TIMEOUT_MS) => {
    if (!workerRef.current) {
      return Promise.resolve({ stdout: '', stderr: '', error: 'Python not initialized.', variables: {} });
    }

    const id = nextId();
    setIsRunning(true);
    setStatus(PYODIDE_STATUS.RUNNING);

    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        pendingRef.current.delete(id);
        setIsRunning(false);
        setIsReady(false);

        // Kill hung worker and restart
        workerRef.current?.terminate();
        initRef.current = false;
        setStatus(PYODIDE_STATUS.ERROR);

        resolve({
          stdout: '',
          stderr: '',
          error: '⏱ Execution timed out (took too long). Restarting Python…',
          variables: {},
        });

        // Auto-restart after timeout
        setTimeout(() => {
          initRef.current = false;
          initialize();
        }, 800);
      }, timeoutMs);

      pendingRef.current.set(id, { resolve, reject: resolve, timer });
      workerRef.current.postMessage({ ...message, id });
    });
  }, [initialize]);

  // ── Public API ─────────────────────────────────────────────────────────────

  /**
   * Execute a Python code string.
   * Returns { stdout, stderr, error, variables }
   */
  const executeCell = useCallback((code, questionVarNames = []) => {
    return sendAndWait({ type: 'exec', code, questionVarNames });
  }, [sendAndWait]);

  /**
   * Execute the setup cell — installs pyquest and binds question proxies.
   */
  const runSetup = useCallback(async (setupOutput, questionVarNames = []) => {
    if (!workerRef.current) {
      return { stdout: setupOutput, stderr: '', error: null, variables: {} };
    }

    const setupCode = `from pyquest import binder\nbinder.bind(globals())`;
    const result = await executeCell(setupCode, questionVarNames);

    // Ensure the expected setup message is shown even if pyquest handled it
    if (!result.error && !result.stdout) {
      return { ...result, stdout: setupOutput };
    }
    return result;
  }, [executeCell]);

  /**
   * Run Python function test cases inside the persistent environment.
   */
  const execTests = useCallback((functionName, testCases) => {
    return sendAndWait({ type: 'exec_tests', functionName, testCases });
  }, [sendAndWait]);

  /**
   * Clear user-defined names from the Python namespace.
   */
  const resetNamespace = useCallback(() => {
    workerRef.current?.postMessage({ type: 'reset' });
  }, []);

  return {
    status,
    isReady,
    isRunning,
    loadError,
    initialize,
    executeCell,
    runSetup,
    execTests,
    resetNamespace,
  };
}
