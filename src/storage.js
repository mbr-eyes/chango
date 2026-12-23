// Sauvegarde locale : réglages, records et étoiles.
// Aucun compte, aucun serveur : tout reste sur l'appareil.

const KEY = 'chango.save.v1';

const DEFAULT_STATE = {
  settings: {
    sound: true,
    vibrations: true,
    reduceMotion: false,
  },
  best: {
    easy: { score: 0, stars: 0 },
    medium: { score: 0, stars: 0 },
    hard: { score: 0, stars: 0 },
  },
  runs: 0,
  coins: 0,
  gems: 0,
  lastPlayed: null,
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function sanitize(raw) {
  const base = clone(DEFAULT_STATE);
  if (!raw || typeof raw !== 'object') return base;

  if (raw.settings && typeof raw.settings === 'object') {
    base.settings.sound = raw.settings.sound !== false;
    base.settings.vibrations = raw.settings.vibrations !== false;
    base.settings.reduceMotion = raw.settings.reduceMotion === true;
  }

  if (raw.best && typeof raw.best === 'object') {
    for (const key of Object.keys(base.best)) {
      const entry = raw.best[key];
      if (!entry || typeof entry !== 'object') continue;
      const score = Number(entry.score);
      const stars = Number(entry.stars);
      if (Number.isFinite(score) && score >= 0) base.best[key].score = Math.floor(score);
      if (Number.isFinite(stars)) base.best[key].stars = Math.max(0, Math.min(3, Math.floor(stars)));
    }
  }

  if (Number.isFinite(Number(raw.runs))) base.runs = Math.max(0, Math.floor(Number(raw.runs)));
  if (Number.isFinite(Number(raw.coins))) base.coins = Math.max(0, Math.floor(Number(raw.coins)));
  if (Number.isFinite(Number(raw.gems))) base.gems = Math.max(0, Math.floor(Number(raw.gems)));
  if (typeof raw.lastPlayed === 'string') base.lastPlayed = raw.lastPlayed;

  return base;
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return clone(DEFAULT_STATE);
    return sanitize(JSON.parse(raw));
  } catch {
    return clone(DEFAULT_STATE);
  }
}

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function recordRun(state, difficulty, score, stars) {
  const best = state.best[difficulty] || { score: 0, stars: 0 };
  const isNewBest = score > best.score;
  if (isNewBest) state.best[difficulty].score = Math.floor(score);
  if (stars > best.stars) state.best[difficulty].stars = stars;
  state.runs += 1;
  state.lastPlayed = new Date().toISOString();
  save(state);
  return {
    isNewBest,
    bestScore: state.best[difficulty].score,
    bestStars: state.best[difficulty].stars,
  };
}

/**
 * Ajoute des récompenses (pièces et gemmes) après une partie.
 * Plus on a d'étoiles, plus la récompense est élevée.
 */
export function addRewards(state, stars) {
  const coinRewards = [0, 10, 25, 50];
  const gemRewards = [0, 0, 1, 3];

  const coins = coinRewards[Math.min(3, Math.max(0, stars))] || 0;
  const gems = gemRewards[Math.min(3, Math.max(0, stars))] || 0;

  state.coins += coins;
  state.gems += gems;
  state.lastPlayed = new Date().toISOString();
  save(state);

  return { coins, gems, totalCoins: state.coins, totalGems: state.gems };
}

export function resetBest(state) {
  state.best = clone(DEFAULT_STATE.best);
  state.coins = 0;
  state.gems = 0;
  state.runs = 0;
  state.lastPlayed = null;
  save(state);
}

export function defaultState() {
  return clone(DEFAULT_STATE);
}
