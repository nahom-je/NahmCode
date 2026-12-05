/**
 * Home.jsx — The NohmCode landing page.
 *
 * Shows:
 * - NohmCode branding and tagline
 * - NohmCode Python product card
 * - Quick stats (XP, streak)
 * - CTA to start learning
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { useProgressContext } from '../context/ProgressContext.jsx';

export default function Home() {
  const { progress } = useProgressContext();

  return (
    <div className="home-page">
      {/* ── Top navigation ── */}
      <nav className="top-nav">
        <div className="nav-inner">
          <Logo />
          <div className="nav-right">
            {progress.totalXP > 0 && (
              <div className="nav-xp">
                <span className="xp-icon">⚡</span>
                <span>{progress.totalXP} XP</span>
              </div>
            )}
            {progress.streak?.count > 1 && (
              <div className="nav-streak">
                🔥 {progress.streak.count}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="hero-section">
        <div className="hero-inner">
          <div className="hero-badge">Interactive Python Learning</div>
          <h1 className="hero-headline">
            Think. Code.<br />
            <span className="hero-accent">Level Up.</span>
          </h1>
          <p className="hero-subline">
            NohmCode is a hands-on programming education platform.
            No videos. No walls of theory.
            Just real code challenges with instant feedback.
          </p>
          <div className="hero-cta-row">
            <Link to="/topic/operators-strings" className="cta-btn cta-primary">
              Start Python →
            </Link>
            <a href="#curriculum" className="cta-btn cta-secondary">
              View Curriculum
            </a>
          </div>
        </div>
        <div className="hero-notebook-preview" aria-hidden="true">
          <NotebookPreview />
        </div>
      </section>

      {/* ── Features ── */}
      <section className="features-section">
        <div className="features-inner">
          <div className="feature-card">
            <div className="feature-icon">📓</div>
            <h3>Kaggle-style Notebooks</h3>
            <p>Interactive notebook interface with persistent Python execution across cells.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">⚡</div>
            <h3>Instant Feedback</h3>
            <p>Run <code>q0.check()</code> and know immediately if you got it right.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">💡</div>
            <h3>Progressive Hints</h3>
            <p>Three-level hint system. Nudge → Key idea → Code skeleton.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🏆</div>
            <h3>XP & Badges</h3>
            <p>Earn XP for every correct answer. First-attempt bonuses. Level badges.</p>
          </div>
        </div>
      </section>

      {/* ── Curriculum ── */}
      <section className="curriculum-section" id="curriculum">
        <div className="curriculum-inner">
          <h2 className="section-title">Python Curriculum</h2>
          <p className="section-subtitle">Five progressive levels. Fourteen hands-on topics.</p>

          <div className="level-cards">
            {CURRICULUM.map((level) => (
              <div key={level.id} className="level-card" style={{ '--level-color': level.color }}>
                <div className="level-badge-area">
                  <div className="level-number">Level {level.id}</div>
                  <div className="level-badge-name">{level.badge}</div>
                </div>
                <div className="level-info">
                  <h3 className="level-title">{level.title}</h3>
                  <ul className="level-topics">
                    {level.topics.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                  <div className="level-boss">⚔ Boss: {level.boss}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Start CTA ── */}
      <section className="start-section">
        <div className="start-inner">
          <h2>Ready to start coding?</h2>
          <p>No account needed. All progress saved locally.</p>
          <Link to="/topic/operators-strings" className="cta-btn cta-primary cta-large">
            Begin NohmCode Python →
          </Link>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="site-footer">
        <div className="footer-inner">
          <img src="/nohmcode-logo.jpg" alt="NohmCode" style={{ height: 32, borderRadius: 4, filter: 'brightness(0) invert(1)' }} />
          <p className="footer-text">
            Built by Nahom · NohmCode Python · Think. Code. Level Up.
          </p>
        </div>
      </footer>
    </div>
  );
}

// ─── Logo ─────────────────────────────────────────────────────────────────────

function Logo({ small }) {
  return (
    <div className={`nohmcode-logo ${small ? 'logo-small' : ''}`}>
      <img
        src="/nohmcode-logo.jpg"
        alt="NohmCode"
        className={small ? 'logo-img-small' : 'logo-img'}
        draggable={false}
      />
      {!small && <span className="logo-product-tag">Python</span>}
    </div>
  );
}
// ─── Notebook preview (decorative) ────────────────────────────────────────────

function NotebookPreview() {
  return (
    <div className="preview-notebook">
      <div className="preview-cell preview-markdown">
        <div className="preview-cell-label">Markdown</div>
        <div className="preview-lines">
          <div className="preview-line preview-h2" />
          <div className="preview-line" />
          <div className="preview-line preview-short" />
        </div>
      </div>
      <div className="preview-cell preview-code">
        <div className="preview-cell-label">Python</div>
        <div className="preview-code-lines">
          <div className="preview-code-line">
            <span className="pv-kw">total_slices</span>
            <span className="pv-op"> = </span>
            <span className="pv-num">3 * 8</span>
          </div>
          <div className="preview-code-line">
            <span className="pv-kw">print</span>
            <span className="pv-op">(</span>
            <span className="pv-str">total_slices</span>
            <span className="pv-op">)</span>
          </div>
        </div>
        <div className="preview-run-btn">▶ Run</div>
      </div>
      <div className="preview-output">
        <span className="preview-out-label">24</span>
      </div>
      <div className="preview-cell preview-check">
        <div className="preview-code-lines">
          <div className="preview-code-line">
            <span className="pv-obj">q0</span>
            <span className="pv-op">.</span>
            <span className="pv-fn">check</span>
            <span className="pv-op">()</span>
          </div>
        </div>
        <div className="preview-check-btn">Check</div>
      </div>
      <div className="preview-feedback preview-correct">
        ✅ Correct! +20 XP
      </div>
    </div>
  );
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const CURRICULUM = [
  {
    id: 1, title: 'First Steps', badge: 'Hatchling', color: '#6366F1',
    boss: 'Tip Calculator',
    topics: ['Operators & Strings', 'Variables', 'Keywords', 'Data Types', 'Type Conversion', 'Errors'],
  },
  {
    id: 2, title: 'Making Decisions', badge: 'Explorer', color: '#10B981',
    boss: 'Password Checker',
    topics: ['String Indexing & Slicing', 'Control Flow', 'Loops'],
  },
  {
    id: 3, title: 'Reusable Code', badge: 'Builder', color: '#F59E0B',
    boss: 'Grade Calculator',
    topics: ['Functions'],
  },
  {
    id: 4, title: 'Collections', badge: 'Architect', color: '#EF4444',
    boss: 'Coffee Shop Orders',
    topics: ['Lists, Tuples & Sets', 'Dictionaries'],
  },
  {
    id: 5, title: 'Writing Python Like a Pro', badge: 'Pythonista', color: '#8B5CF6',
    boss: 'Bank Account',
    topics: ['Type Hints & Docstrings', 'Classes & Methods'],
  },
];

