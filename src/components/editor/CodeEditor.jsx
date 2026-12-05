/**
 * CodeEditor.jsx — Dark theme + NohmCode colors
 * CodeMirror 6 Python editor
 */

import React from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { EditorView } from '@codemirror/view';

// ── NohmCode Dark Theme ────────────────────────────────────────────────────────

const nohmDark = EditorView.theme({
  '&': {
    fontSize: '14px',
    fontFamily: '"JetBrains Mono", "Fira Code", monospace',
    backgroundColor: '#111111',
    color: '#E0E0E0',
  },
  '.cm-content': {
    padding: '14px 0',
    minHeight: '72px',
    caretColor: '#3B9EFF',
  },
  '.cm-line': { padding: '0 18px' },
  '.cm-focused': { outline: 'none' },
  '.cm-gutters': {
    backgroundColor: '#0D0D0D',
    color: '#333',
    borderRight: '1px solid rgba(255,255,255,0.06)',
    padding: '0 6px',
    minWidth: '42px',
  },
  '.cm-activeLineGutter': { backgroundColor: 'rgba(255,255,255,0.03)' },
  '.cm-activeLine':       { backgroundColor: 'rgba(255,255,255,0.025)' },
  '.cm-selectionBackground': { backgroundColor: 'rgba(59,158,255,0.18) !important' },
  '&.cm-focused .cm-selectionBackground': { backgroundColor: 'rgba(59,158,255,0.22) !important' },
  '.cm-cursor': { borderLeftColor: '#3B9EFF', borderLeftWidth: '2px' },
  '.cm-matchingBracket': { backgroundColor: 'rgba(59,158,255,0.15)', color: '#fff !important' },

  // ── Python token colours ──
  '.tok-keyword':      { color: '#79B8FF', fontWeight: '600' },     // blue — def, if, for…
  '.tok-string':       { color: '#85E89D' },                         // green — strings
  '.tok-string2':      { color: '#85E89D' },                         // green — f-strings
  '.tok-number':       { color: '#FFD43B' },                         // gold — numbers
  '.tok-comment':      { color: '#404040', fontStyle: 'italic' },    // dim — comments
  '.tok-variableName': { color: '#E0E0E0' },                         // white — variables
  '.tok-operator':     { color: '#F8F8F2' },                         // light — operators
  '.tok-punctuation':  { color: '#666' },                            // dim — brackets
  '.tok-propertyName': { color: '#A5D6FF' },                         // light blue — attributes
  '.tok-typeName':     { color: '#C084FC' },                         // purple — class names
  '.tok-function':     { color: '#3B9EFF' },                         // blue — function names
  '.tok-bool':         { color: '#79B8FF', fontWeight: '600' },      // blue — True/False
  '.tok-null':         { color: '#79B8FF', fontWeight: '600' },      // blue — None
  '.tok-definitionKeyword': { color: '#F97583', fontWeight: '600' }, // pink — def, class
}, { dark: true });

const extensions = [python(), nohmDark];

export default function CodeEditor({
  value,
  onChange,
  onRun,
  isRunning = false,
  readOnly = false,
  minHeight = '80px',
}) {
  return (
    <div className="code-editor-wrapper">
      <CodeMirror
        value={value}
        extensions={extensions}
        onChange={onChange}
        readOnly={readOnly}
        theme="dark"
        basicSetup={{
          lineNumbers:           true,
          highlightActiveLine:   true,
          highlightSelectionMatches: false,
          autocompletion:        false,
          foldGutter:            false,
          dropCursor:            false,
          allowMultipleSelections: false,
          indentOnInput:         true,
          bracketMatching:       true,
          closeBrackets:         true,
          crosshairCursor:       false,
          highlightActiveLineGutter: true,
        }}
        style={{ minHeight }}
        onKeyDown={(e) => {
          const isMac = navigator.platform.toUpperCase().includes('MAC');
          if ((isMac ? e.metaKey : e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault();
            onRun?.();
          }
        }}
      />
    </div>
  );
}
