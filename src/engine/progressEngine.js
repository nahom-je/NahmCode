/**
 * progressEngine.js
 *
 * Manages all progress calculations: XP totals, topic unlocking,
 * badge awards, streak tracking, and daily challenge state.
 *
 * All state is stored in localStorage via usePersistentState.
 * This module is pure logic — no React, no side effects.
 */

// ─── Constants ────────────────────────────────────────────────────────────────

export const PASS_THRESHOLD = 7; // correct questions needed to unlock next topic
export const TOTAL_QUESTIONS = 10; // per topic (Levels 1-2)

export const LEVELS = [
  { id: 1, title: 'First Steps', badge: 'Hatchling', color: '#6366F1' },
  { id: 2, title: 'Making Decisions', badge: 'Explorer', color: '#10B981' },
  { id: 3, title: 'Reusable Code', badge: 'Builder', color: '#F59E0B' },
  { id: 4, title: 'Collections', badge: 'Architect', color: '#EF4444' },
  { id: 5, title: 'Writing Python Like a Pro', badge: 'Pythonista', color: '#8B5CF6' },
];

// ─── Computed helpers ─────────────────────────────────────────────────────────

/**
 * Calculate XP total from all question states.
 * @param {Object} questionStates - Map of questionId → state
 */
export function computeTotalXP(questionStates) {
  return Object.values(questionStates).reduce((sum, qs) => sum + (qs.xpEarned || 0), 0);
}

/**
 * Calculate how many questions in a topic were completed correctly.
 * @param {string} topicId
 * @param {Object} questionStates
 * @param {Array} questionIds
 */
export function computeTopicScore(topicId, questionStates, questionIds) {
  return questionIds.filter((id) => questionStates[id]?.completed).length;
}

/**
 * Determine if a topic is unlocked given completed topic IDs.
 * Topic 0 in each level is always unlocked (or the next after boss).
 */
export function isTopicUnlocked(topicIndex, completedTopics, topics) {
  if (topicIndex === 0) return true;
  const prev = topics[topicIndex - 1];
  return completedTopics.includes(prev?.id);
}

/**
 * Check if a topic is completed (score >= PASS_THRESHOLD).
 */
export function isTopicCompleted(topicId, questionStates, questionIds) {
  const score = computeTopicScore(topicId, questionStates, questionIds);
  return score >= PASS_THRESHOLD;
}

/**
 * Update streak based on last activity date.
 * @param {Object} streakState - { count, lastDate }
 * @returns {Object} Updated streak state
 */
export function updateStreak(streakState) {
  const today = new Date().toDateString();
  const { count = 0, lastDate = null } = streakState;

  if (lastDate === today) return streakState;

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  if (lastDate === yesterday.toDateString()) {
    return { count: count + 1, lastDate: today };
  }

  // Streak broken
  return { count: 1, lastDate: today };
}

/**
 * Get the current XP level tier label.
 */
export function getXPTier(totalXP) {
  if (totalXP >= 1000) return 'Master';
  if (totalXP >= 500) return 'Expert';
  if (totalXP >= 200) return 'Intermediate';
  if (totalXP >= 50) return 'Learner';
  return 'Beginner';
}

