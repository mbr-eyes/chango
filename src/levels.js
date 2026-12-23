// ============================================================
// CHANGO — Les 32 étapes du rituel
// Progression linéaire : chaque niveau gagne en difficulté.
// ============================================================

import { DIFFICULTIES } from './config.js?v=16';

const EASY = DIFFICULTIES.easy;
const MEDIUM = DIFFICULTIES.medium;
const HARD = DIFFICULTIES.hard;

// Noms d'étapes en français, thématiques jungle / fruits.
const LEVEL_NAMES = [
  'Les premiers fruits',
  'La clairière calme',
  'Le goût de la mangue',
  'Deux coupes suffisent',
  'Le réveil de Chango',
  'Vent dans les feuilles',
  'La cascade de bananes',
  'Le singe espiègle',
  'La forêt s’éveille',
  'Rituel des premiers coups',

  'Le temple caché',
  'Les lianes s’entrelacent',
  'Ananas dorés',
  'Le gardien du seuil',
  'Trois cases, un destin',
  'Le marais brumeux',
  'Le sommet fruité',
  'Chango observe',
  'Le chemin de pierre',
  'L’offrande complète',

  'Le volcan s’assoupit',
  'Les pitayas brillent',
  'Le palais de jade',
  'Le rythme de la jungle',
  'Cocos sous la lune',
  'Le serpent charmé',
  'L’arbre aux mille fruits',
  'La pleine lune de Chango',

  'Le cœur de la jungle',
  'Les fruits interdits',
  'Le temple perdu',
  'Le rugissement final',
];

export const LEVELS = LEVEL_NAMES.map((name, index) => {
  const id = index + 1;
  let difficultyKey, cols, rows, fruitCount, baseMoves, target;

  if (id <= 10) {
    difficultyKey = 'easy';
    cols = EASY.cols;
    rows = EASY.rows;
    fruitCount = EASY.fruitCount;
    baseMoves = EASY.baseMoves - Math.min(4, Math.floor((id - 1) / 2));
    target = 1200 + (id - 1) * 140;
  } else if (id <= 20) {
    difficultyKey = 'easy';
    cols = 6;
    rows = 6;
    fruitCount = 4;
    baseMoves = 20 - Math.min(4, Math.floor((id - 11) / 2));
    target = 2400 + (id - 11) * 110;
  } else if (id <= 26) {
    difficultyKey = 'medium';
    cols = MEDIUM.cols;
    rows = MEDIUM.rows;
    fruitCount = MEDIUM.fruitCount;
    baseMoves = MEDIUM.baseMoves - Math.min(4, Math.floor((id - 21) / 2));
    target = 3000 + (id - 21) * 160;
  } else {
    difficultyKey = 'hard';
    cols = HARD.cols;
    rows = HARD.rows;
    fruitCount = HARD.fruitCount;
    baseMoves = HARD.baseMoves - Math.min(4, Math.floor((id - 27) / 2));
    target = 4200 + (id - 27) * 180;
  }

  baseMoves = Math.max(8, baseMoves);
  target = Math.floor(target);

  return {
    id,
    name,
    difficultyKey,
    cols,
    rows,
    fruitCount,
    baseMoves,
    target,
    // Les étapes avancées commencent avec moins de cases communes dans le rituel
    ritualBias: id > 16 ? 'rare' : id > 8 ? 'mixed' : 'common',
  };
});

export function getLevel(id) {
  return LEVELS.find((l) => l.id === id) || null;
}

export function getLevelByIndex(index) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
}

export function totalLevels() {
  return LEVELS.length;
}
