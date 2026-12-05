# NohmCode Python

> **Think. Code. Level Up.**

An interactive Python learning platform built by Nahom. NohmCode Python is a hands-on coding education experience inspired by Kaggle Learn notebooks — no videos, no walls of theory, just real Python exercises with instant feedback.

---

## Features

- **Kaggle-style interactive notebooks** — vertically scrolling, cell-by-cell
- **Persistent Python environment** — variables survive across cells (Pyodide, Stage 2+)
- **Question API** — `q0.check()`, `q0.hint()`, `q0.solution()` execute directly in code cells
- **Progressive hints** — three levels per question: nudge → key idea → code skeleton
- **Solution locking** — solutions unlock only after the student attempts `q.check()` first
- **XP & gamification** — first-attempt bonuses, hint penalties, streaks, badges
- **All progress saved locally** — localStorage, no backend, no account
- **JSON-driven curriculum** — add questions without touching React components
- **Five levels, fourteen topics** — from "Hello World" to Classes & Type Hints

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + Vite |
| Language | JavaScript (ES2022) |
| Routing | React Router v6 |
| Styling | Custom CSS (global.css + notebook.css + home.css) |
| Code editor | CodeMirror 6 via `@uiw/react-codemirror` |
| Python runtime | Pyodide (Stage 2) / Mock executor (Stage 1) |
| Execution | Web Worker (Stage 2) |
| State | `useState` + `useReducer` + `usePersistentState` (localStorage) |
| Markdown | `react-markdown` + `remark-gfm` |

---

## Installation

```bash
cd NohmCode
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## Running

```bash
npm run dev        # Start Vite dev server (hot reload)
npm run build      # Production build → dist/
npm run preview    # Preview the production build locally
```

---

## Project Structure

```
src/
├── components/notebook/    Notebook.jsx, MarkdownCell, CodeCell, OutputCell, HintCell, SolutionCell, NotebookProgress
├── components/editor/      CodeEditor.jsx  (CodeMirror 6)
├── components/questions/   QuestionFeedback.jsx
├── hooks/                  usePyodide, usePersistentState, useProgress, useKeyboardShortcuts
├── engine/                 mockExecutor (Stage 1), pyquestBridge, testRunner, progressEngine
├── data/                   questions.json   ← all curriculum lives here
├── pages/                  Home.jsx, Topic.jsx
├── context/                ProgressContext.jsx
├── styles/                 global.css, notebook.css, home.css
├── App.jsx
└── main.jsx
```

---

## Routes

| Route | Description |
|---|---|
| `/` | Landing page with curriculum overview |
| `/topic/:id` | Full interactive notebook (`:id` = topic `slug`) |

---

## Question API

```js
q0.check(userCode)   // { correct, message, detail, xp, xpLabel, tests }
q0.hint()            // { level, text, totalHints }  — progressive, call repeatedly
q0.solution()        // { locked, code, explanation } — locked until first check()
q0.getState()        // { attempts, hintsUsed, completed, solutionSeen, xpEarned }
q0.reset()           // resets state (review mode)
```

---

## Adding Questions

Edit `src/data/questions.json`. No React changes needed.

```json
{
  "id": "my-topic-00",
  "index": 0,
  "varName": "q0",
  "stage": "warmup",
  "difficulty": 1,
  "type": "code",
  "title": "Question Title",
  "description": "## Markdown description",
  "starter": "result = ____",
  "validationType": "variable",
  "variableName": "result",
  "expectedValue": 42,
  "hints": ["Hint 1", "Hint 2", "Hint 3"],
  "solution": "result = 42",
  "explanation": "Why this works."
}
```

---

## Progression

- **7/10** correct unlocks the next topic
- Boss Challenge unlocks the next level + badge
- **XP**: +20 (first attempt, no hints) · +10−2n (with hints) · 0 (solution viewed)

---

## Development Stages

| Stage | Status | Description |
|---|---|---|
| **Stage 1** | ✅ **Done** | Notebook UI, mock execution, question API, one full topic (10 questions) |
| **Stage 2** | ✅ **Done** | Pyodide + Web Worker, persistent Python env, real pyquest module, variable extraction |
| Stage 3 | ⏳ | All 5 levels, unlocking, badges, visual learning path, placement test |
| Stage 4 | ⏳ | Full curriculum — 14 topics, all 6 question types |
| Stage 5 | ⏳ | Daily challenge, review mode, streaks, shareable progress cards |

---

*NohmCode · Built by Nahom · Think. Code. Level Up.*
