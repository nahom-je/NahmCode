/**
 * MarkdownCell.jsx
 *
 * Renders a static Markdown instruction cell in the notebook.
 * Visual: white background, subtle left border, rendered HTML from markdown.
 */

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function MarkdownCell({ content }) {
  return (
    <div className="notebook-cell markdown-cell">
      <div className="cell-type-indicator markdown-indicator">
        <span>Markdown</span>
      </div>
      <div className="markdown-content prose">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
}

