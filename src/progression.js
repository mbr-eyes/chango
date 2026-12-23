// ============================================================
// CHANGO — Progression des 32 étapes
// Tout reste sur l'appareil (localStorage). Aucun compte.
// ============================================================

import { totalLevels } from './levels.js?v=16';
import * as store from './storage.js?v=16';

const PROGRESSION_KEY = 'chango.progression.v1';

const DEFAULT_PROGRESSION = {
  currentLevel: 1,        // niveau en cours / dernier joué
  unlockedLevels: [1],    // tableau des IDs débloqués
  bestByLevel: {},        // { [id]: { score, stars } }
  starsByLevel: {},       // { [id]: stars }
  runsByLevel: {},        // { [id]: count }
  lastPlayed: null,
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function sanitize(raw) {
  const base = clone(DEFAULT_PROGRESSION);
  if (!raw || typeof raw !== 'object') return base;

  if (Number.isFinite(Number(raw.currentLevel))) {
    base.currentLevel = Math.max(1, Math.min(totalLevels(), Math.floor(Number(raw.currentLevel))));
  }

  if (Array.isArray(raw.unlockedLevels)) {
    base.unlockedLevels = raw.unlockedLevels
      .filter((id) => Number.isFinite(Number(id)) && Number(id) >= 1 && Number(id) <= totalLevels())
      .map((id) => Number(id));
    // Toujours inclure le niveau 1
    if (!base.unlockedLevels.includes(1)) base.unlockedLevels.push(1);
    base.unlockedLevels = [...new Set(base.unlockedLevels)].sort((a, b) => a - b);
  }

  if (raw.bestByLevel && typeof raw.bestByLevel === 'object') {
    for (const [key, value] of Object.entries(raw.bestByLevel)) {
      const id = Number(key);
      if (!Number.isFinite(id) || id < 1 || id > totalLevels()) continue;
      if (!value || typeof value !== 'object') continue;
      const score = Number(value.score);
      const stars = Number(value.stars);
      if (Number.isFinite(score) && score >= 0) {
        if (!base.bestByLevel[id]) base.bestByLevel[id] = { score: 0, stars: 0 };
        base.bestByLevel[id].score = Math.floor(score);
      }
      if (Number.isFinite(stars)) {
        if (!base.bestByLevel[id]) base.bestByLevel[id] = { score: 0, stars: 0 };
        base.bestByLevel[id].stars = Math.max(0, Math.min(3, Math.floor(stars)));
      }
    }
  }

  if (typeof raw.lastPlayed === 'string') base.lastPlayed = raw.lastPlayed;

  return base;
}

export function loadProgression() {
  try {
    const raw = localStorage.getItem(PROGRESSION_KEY);
    if (!raw) return clone(DEFAULT_PROGRESSION);
    return sanitize(JSON.parse(raw));
  } catch {
    return clone(DEFAULT_PROGRESSION);
  }
}

export function saveProgression(state) {
  try {
    localStorage.setItem(PROGRESSION_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function isUnlocked(state, levelId) {
  return state.unlockedLevels.includes(levelId);
}

export function unlockNext(state, completedLevelId) {
  const next = completedLevelId + 1;
  if (next > totalLevels()) return state; // Aucun niveau suivant
  if (!state.unlockedLevels.includes(next)) {
    state.unlockedLevels.push(next);
    state.unlockedLevels.sort((a, b) => a - b);
  }
  state.currentLevel = Math.max(state.currentLevel, next);
  state.lastPlayed = new Date().toISOString();
  saveProgression(state);
  return { unlocked: next };
}

export function recordLevelResult(state, levelId, score, stars) {
  if (!state.bestByLevel[levelId]) {
    state.bestByLevel[levelId] = { score: 0, stars: 0 };
  }
  const best = state.bestByLevel[levelId];
  const isNewBest = score > best.score;
  if (isNewBest) best.score = Math.floor(score);
  if (stars > best.stars) best.stars = stars;

  state.runsByLevel[levelId] = (state.runsByLevel[levelId] || 0) + 1;
  state.currentLevel = levelId;
  state.lastPlayed = new Date().toISOString();
  saveProgression(state);
  return { isNewBest, bestScore: best.score, bestStars: best.stars };
}

export function resetProgression(state) {
  state.currentLevel = 1;
  state.unlockedLevels = [1];
  state.bestByLevel = {};
  state.starsByLevel = {};
  state.runsByLevel = {};
  state.lastPlayed = null;
  saveProgression(state);
}

export function defaultProgression() {
  return clone(DEFAULT_PROGRESSION);
}
