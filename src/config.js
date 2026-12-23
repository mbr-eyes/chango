// ============================================================
// CHANGO — configuration du jeu
// Toutes les valeurs d'équilibrage sont ici, pour faciliter les réglages.
// ============================================================

export const DIFFICULTIES = {
  easy: {
    key: 'easy',
    name: 'Facile',
    icon: '🌱',
    cols: 6,
    rows: 6,
    fruitCount: 4,
    baseMoves: 24,
    target: 3000,
  },
  medium: {
    key: 'medium',
    name: 'Moyen',
    icon: '🔥',
    cols: 7,
    rows: 7,
    fruitCount: 5,
    baseMoves: 22,
    target: 2600,
  },
  hard: {
    key: 'hard',
    name: 'Difficile',
    icon: '💀',
    cols: 8,
    rows: 8,
    fruitCount: 6,
    baseMoves: 20,
    target: 2200,
  },
};

export const DIFFICULTY_ORDER = ['easy', 'medium', 'hard'];

export const RARITIES = {
  common: {
    key: 'common',
    name: 'Commune',
    tier: 1,
    cost: 0,
    color: '#4cc9f0',
  },
  rare: {
    key: 'rare',
    name: 'Rare',
    tier: 2,
    cost: 1,
    color: '#a855f7',
  },
  epic: {
    key: 'epic',
    name: 'Épique',
    tier: 3,
    cost: 2,
    color: '#ffd166',
  },
};

export const RARITY_ORDER = ['common', 'rare', 'epic'];

export const ROMAN = ['I', 'II', 'III'];

// Les cinq pouvoirs. Le niveau (1 à 3) est donné par la rareté de la case.
export const POWERS = {
  bomb: {
    name: 'Bombe',
    color: '#ff6b6b',
    tagline: 'Fait le ménage.',
    desc: [
      'Éclate une zone de 3×3.',
      'Éclate une zone de 4×4.',
      'Éclate une zone de 5×5.',
    ],
    area: [3, 4, 5],
    flat: [80, 160, 260],
    moveCost: 1,
  },
  joker: {
    name: 'Joker',
    color: '#c084fc',
    tagline: 'La couleur de ton choix.',
    desc: [
      'Efface une couleur au choix.',
      'Efface deux couleurs au choix.',
      'Efface trois couleurs au choix.',
    ],
    colors: [1, 2, 3],
    perTile: [25, 40, 60],
    moveCost: 1,
  },
  moves: {
    name: '+Coups',
    color: '#5eead4',
    tagline: 'Un second souffle.',
    desc: [
      '+3 coups supplémentaires.',
      '+5 coups supplémentaires.',
      '+8 coups supplémentaires.',
    ],
    add: [3, 5, 8],
    moveCost: 0,
  },
  shuffle: {
    name: 'Mélange',
    color: '#67e8f9',
    tagline: 'Un plateau tout neuf.',
    desc: [
      'Mélange le plateau et garantit un groupe de 4.',
      'Mélange le plateau et garantit un groupe de 5.',
      'Mélange le plateau et garantit un groupe de 6.',
    ],
    group: [4, 5, 6],
    flat: [40, 80, 120],
    moveCost: 1,
  },
  x2: {
    name: 'x2',
    color: '#fde68a',
    tagline: 'Deux fois plus de points.',
    desc: [
      'Double les points des 3 prochains coups.',
      'Double les points des 5 prochains coups.',
      'Double les points des 7 prochains coups.',
    ],
    clears: [3, 5, 7],
    moveCost: 0,
  },
};

export const POWER_IDS = Object.keys(POWERS);

export const COMBO_MULTIPLIERS = [1, 1.5, 2, 2.5, 3];
export const COMBO_WINDOW_MS = 5000;

export const STARS = [
  { threshold: 1, label: 'Objectif atteint' },
  { threshold: 1.5, label: 'Deux étoiles' },
  { threshold: 2, label: 'Trois étoiles' },
];

export function shuffle(array, rng = Math.random) {
  const out = array.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Six cases : les cinq pouvoirs + un doublon, deux de chaque rareté.
// Le joueur ne connaît que la rareté avant d'ouvrir.
export function generateCases(rng = Math.random) {
  const unique = shuffle(POWER_IDS, rng);
  const powers = unique.slice(0, 5);
  powers.push(powers[Math.floor(rng() * powers.length)]);

  const rarities = shuffle(
    ['common', 'common', 'rare', 'rare', 'epic', 'epic'],
    rng
  );

  const cases = powers.map((power, index) => ({
    id: `case-${index}-${Math.random().toString(36).slice(2, 7)}`,
    power,
    rarity: rarities[index],
  }));

  return shuffle(cases, rng);
}

export function ritualCost(cases) {
  return cases.reduce((sum, c) => sum + RARITIES[c.rarity].cost, 0);
}

export function starsForScore(score, target) {
  if (!target || score < target) return 0;
  if (score >= target * 2) return 3;
  if (score >= target * 1.5) return 2;
  return 1;
}
