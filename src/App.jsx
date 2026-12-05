/**
 * App.jsx — Root application component.
 * Sets up routing and global context providers.
 */

import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProgressProvider } from './context/ProgressContext.jsx';
import Home from './pages/Home.jsx';
import Topic from './pages/Topic.jsx';
import './styles/global.css';
import './styles/notebook.css';
import './styles/notebook-stage2.css';
import './styles/home.css';

export default function App() {
  return (
    <ProgressProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/topic/:id" element={<Topic />} />
        </Routes>
      </BrowserRouter>
    </ProgressProvider>
  );
}
