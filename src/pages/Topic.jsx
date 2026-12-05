/**
 * Topic.jsx
 *
 * Page that renders a full Notebook for a given topic slug.
 * Loads topic data from questions.json.
 */

import React, { useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import Notebook from '../components/notebook/Notebook.jsx';
import questionsData from '../data/questions.json';

export default function Topic() {
  const { id: slug } = useParams();

  const topic = useMemo(
    () => questionsData.topics.find((t) => t.slug === slug || t.id === slug),
    [slug]
  );

  if (!topic) {
    return (
      <div className="not-found-page">
        <div className="not-found-inner">
          <h1>Topic not found</h1>
          <p>We could not find a topic with that ID.</p>
          <Link to="/" className="cta-btn cta-primary">← Back to Home</Link>
        </div>
      </div>
    );
  }

  return <Notebook topic={topic} />;
}

