/**
 * useProgress.js
 *
 * Central hook for all progress-related state.
 * Wraps usePersistentState with progress-specific selectors and actions.
 */

import { useCallback } from 'react';
import { usePersistentState } from './usePersistentState.js';
import { updateStreak } from '../engine/progressEngine.js';

const DEFAULT_PROGRESS = {
  questionStates: {},    // { [questionId]: { attempts, hintsUsed, completed, xpEarned, ... } }
  completedTopics: [],   // array of topic IDs
  earnedBadges: [],      // array of badge names
  totalXP: 0,
  streak: { count: 0, lastDate: null },
};

export function useProgress() {
  const [progress, setProgress] = usePersistentState('nohmcode_progress_v1', DEFAULT_PROGRESS);

  const updateQuestionState = useCallback((questionId, newState) => {
    setProgress((prev) => {
      const existing = prev.questionStates[questionId] || {};
      const merged = { ...existing, ...newState };

      // Recalculate total XP
      const allStates = { ...prev.questionStates, [questionId]: merged };
      const totalXP = Object.values(allStates).reduce((sum, qs) => sum + (qs.xpEarned || 0), 0);

      return {
        ...prev,
        questionStates: allStates,
        totalXP,
        streak: updateStreak(prev.streak),
      };
    });
  }, [setProgress]);

  const markTopicComplete = useCallback((topicId) => {
    setProgress((prev) => ({
      ...prev,
      completedTopics: prev.completedTopics.includes(topicId)
        ? prev.completedTopics
        : [...prev.completedTopics, topicId],
    }));
  }, [setProgress]);

  const awardBadge = useCallback((badge) => {
    setProgress((prev) => ({
      ...prev,
      earnedBadges: prev.earnedBadges.includes(badge)
        ? prev.earnedBadges
        : [...prev.earnedBadges, badge],
    }));
  }, [setProgress]);

  const resetAll = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
  }, [setProgress]);

  return {
    progress,
    updateQuestionState,
    markTopicComplete,
    awardBadge,
    resetAll,
  };
}

