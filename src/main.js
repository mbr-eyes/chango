// ============================================================
// CHANGO — chef d'orchestre de l'interface.
// ============================================================

import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  POWERS,
  RARITIES,
  ROMAN,
  generateCases,
  ritualCost,
} from './config.js?v=16';
import { mascotSVG } from './mascot.js?v=16';
import { powerIcon } from './powers.js?v=16';
import { Game } from './game.js?v=17';
import { FX } from './fx.js?v=16';
import * as store from './storage.js?v=16';
import * as audio from './audio.js?v=16';
import { LEVELS, getLevel, totalLevels } from './levels.js?v=16';
import {
  loadProgression,
  saveProgression,
  isUnlocked,
  unlockNext,
  recordLevelResult,
  defaultProgression,
} from './progression.js?v=16';

const $ = (id) => document.getElementById(id);

const state = {
  data: store.load(),
  progression: loadProgression(),
  screen: 'home',
  difficulty: 'easy',
  currentLevelId: null,
  cases: [],
  selected: new Set(),
  selectedCases: [],
  revealIndex: 0,
  revealSeen: [],
  revealTimer: null,
  game: null,
  toastTimer: null,
  resetArmed: false,
  resetTimer: null,
  deferredPrompt: null,
};

let fx = null;

function formatNumber(value) {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function starsText(count) {
  return '★'.repeat(count) + '☆'.repeat(3 - count);
}

// ------------------------------------------------------------
// Démarrage
// ------------------------------------------------------------

function boot() {
  fx = new FX($('fx-canvas'));
  $('mascot-home').innerHTML = mascotSVG('happy', 'home');
  $('mascot-game').innerHTML = mascotSVG('happy', 'hud');
  $('mascot-result').innerHTML = mascotSVG('happy', 'result');

  applySettings();
  renderHome();
  initFireflies();
  bindEvents();
  setupInstall();
  registerServiceWorker();

  const unlock = () => {
    audio.init();
    audio.resume();
  };
  window.addEventListener('pointerdown', unlock, { once: true, passive: true });
  window.addEventListener('keydown', unlock, { once: true });
}

function applySettings() {
  const settings = state.data.settings;
  document.body.classList.toggle('reduce-motion', settings.reduceMotion);
  audio.setEnabled(settings.sound);
  fx?.setReduced(settings.reduceMotion);

  const sound = $('setting-sound');
  const vibrations = $('setting-vibrations');
  const motion = $('setting-motion');
  if (sound) sound.checked = settings.sound;
  if (vibrations) vibrations.checked = settings.vibrations;
  if (motion) motion.checked = settings.reduceMotion;

  if (state.game) state.game.settings = settings;
}

function renderHome() {
  for (const key of DIFFICULTY_ORDER) {
    const best = state.data.best[key] || { score: 0, stars: 0 };
    const scoreEl = $(`best-${key}`);
    const starsEl = $(`stars-${key}`);
    if (scoreEl) scoreEl.textContent = best.score > 0 ? formatNumber(best.score) : '—';
    if (starsEl) {
      starsEl.textContent = starsText(best.stars);
      starsEl.setAttribute('aria-label', `${best.stars} étoile${best.stars > 1 ? 's' : ''} sur 3`);
    }
  }
  updateDifficultyCards();

  // Progression sur l'accueil
  const prog = state.progression;
  const unlocked = prog.unlockedLevels.length;
  const total = totalLevels();
  const last = prog.currentLevel;
  const el = $('map-progress');
  if (el) el.textContent = `Étape ${last} / ${total} · ${unlocked} débloqué${unlocked > 1 ? 's' : ''}`;
}

function renderMap() {
  const container = $('map-container');
  const progress = $('map-progress');
  if (!container || !progress) return;

  const prog = state.progression;
  const unlockedSet = new Set(prog.unlockedLevels);
  const currentLevel = prog.currentLevel;
  const total = totalLevels();

  container.innerHTML = '';

  // Compteur de pièces (barre haute, style image de référence)
  const coinsEl = $('map-coins');
  if (coinsEl) coinsEl.textContent = formatNumber(state.data.coins || 0);

  // Compteur d'étoiles totales (bas de carte)
  let totalStars = 0;
  for (const best of Object.values(prog.bestByLevel)) {
    totalStars += Math.max(0, Math.min(3, best.stars || 0));
  }
  const starsEl = $('map-stars');
  if (starsEl) starsEl.textContent = `${totalStars} / ${total * 3}`;

  // 32 tuiles illustrées en grille de 4 colonnes
  for (let i = 1; i <= total; i++) {
    const level = getLevel(i);
    const unlocked = unlockedSet.has(i);
    const isLocked = !unlocked;
    const isCurrent = i === currentLevel && unlocked;
    const best = prog.bestByLevel[i] || { stars: 0 };
    const stars = Math.max(0, Math.min(3, best.stars || 0));

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `map-card${isLocked ? ' is-locked' : ''}${isCurrent ? ' is-current' : ''}`;
    btn.dataset.level = String(i);
    btn.disabled = isLocked;
    btn.title = isLocked ? "Terminez l'étape précédente pour débloquer." : level.name;
    btn.setAttribute(
      'aria-label',
      `Étape ${i} : ${level.name} ${
        isLocked ? '— verrouillé' : stars > 0 ? `— ${stars} étoile${stars > 1 ? 's' : ''}` : '— à jouer'
      }`
    );

    const starsHtml = [0, 1, 2]
      .map((k) => (k < stars ? '<span class="s-on">★</span>' : '★'))
      .join('');

    btn.innerHTML = `
      <span class="map-card__number">${i}</span>
      <span class="map-card__stars"${isLocked ? ' aria-hidden="true"' : ` aria-label="${stars} étoile${stars > 1 ? 's' : ''} sur 3"`}>${starsHtml}</span>
      ${isLocked ? '<span class="map-card__lock" aria-hidden="true"></span>' : ''}
    `;

    btn.addEventListener('click', () => {
      if (isLocked) return;
      audio.sfx.click();
      goLevel(i);
    });

    container.append(btn);
  }

  progress.textContent = `Étape ${currentLevel} / ${total} · ${prog.unlockedLevels.length} débloqué${prog.unlockedLevels.length > 1 ? 's' : ''}`;
}

function goLevel(levelId) {
  const level = getLevel(levelId);
  if (!level) return;
  state.currentLevelId = levelId;
  state.difficulty = level.difficultyKey; // pour l'affichage difficulté sur le HUD

  // Préparer le rituel pour ce niveau
  state.cases = generateCases();
  state.selected.clear();
  state.selectedCases = [];
  state.revealSeen = [];
  state.revealIndex = 0;
  renderCases();
  updateRitualForLevel(level);
  showScreen('ritual');
  audio.sfx.click();

  const scroller = document.querySelector('.ritual-scroll');
  if (scroller) scroller.scrollTop = 0;
}

function updateDifficultyCards() {
  for (const card of document.querySelectorAll('.difficulty-card')) {
    const selected = card.dataset.difficulty === state.difficulty;
    card.classList.toggle('is-selected', selected);
    card.setAttribute('aria-checked', selected ? 'true' : 'false');
  }
}

function initFireflies() {
  const container = $('fireflies');
  if (!container) return;
  for (let i = 0; i < 14; i++) {
    const fly = document.createElement('span');
    fly.className = 'firefly';
    fly.style.left = `${Math.random() * 100}%`;
    fly.style.top = `${15 + Math.random() * 75}%`;
    fly.style.animationDelay = `${-Math.random() * 7}s`;
    fly.style.animationDuration = `${5 + Math.random() * 5}s`;
    container.append(fly);
  }
}

// ------------------------------------------------------------
// Navigation & overlays
// ------------------------------------------------------------

function showScreen(name) {
  state.screen = name;
  for (const screen of document.querySelectorAll('.screen')) {
    const active = screen.id === `screen-${name}`;
    screen.classList.toggle('is-active', active);
    screen.setAttribute('aria-hidden', active ? 'false' : 'true');
  }
}

function openOverlay(id) {
  const el = $(id);
  if (!el) return;
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');
}

function closeOverlay(id) {
  const el = $(id);
  if (!el) return;
  el.classList.remove('is-open');
  el.setAttribute('aria-hidden', 'true');
}

function isOverlayOpen(id) {
  return $(id)?.classList.contains('is-open') ?? false;
}

function toast(message, duration = 2400) {
  const el = $('toast');
  if (!el) return;
  clearTimeout(state.toastTimer);
  el.textContent = message;
  el.classList.add('is-visible');
  state.toastTimer = setTimeout(() => el.classList.remove('is-visible'), duration);
}

function goHome() {
  state.game?.destroy();
  state.game = null;
  clearTimeout(state.revealTimer);
  for (const id of [
    'result-overlay',
    'pause-overlay',
    'settings-overlay',
    'howto-overlay',
    'install-overlay',
    'reveal-overlay',
  ]) {
    closeOverlay(id);
  }
  showScreen('home');
  renderHome();
}

function goRitual() {
  state.game?.destroy();
  state.game = null;
  state.currentLevelId = null; // mode libre (hors carte)
  clearTimeout(state.revealTimer);
  closeOverlay('result-overlay');
  closeOverlay('howto-overlay');
  closeOverlay('pause-overlay');

  state.cases = generateCases();
  state.selected.clear();
  state.selectedCases = [];
  state.revealSeen = [];
  state.revealIndex = 0;
  renderCases();
  updateRitual();
  showScreen('ritual');
  audio.sfx.click();

  const scroller = document.querySelector('.ritual-scroll');
  if (scroller) scroller.scrollTop = 0;
}

// ------------------------------------------------------------
// Rituel
// ------------------------------------------------------------

function renderCases() {
  const container = $('cases');
  container.innerHTML = state.cases
    .map((item, index) => {
      const rarity = RARITIES[item.rarity];
      const cost = rarity.cost;
      const costLabel = cost === 0 ? 'Gratuit' : `-${cost} coup${cost > 1 ? 's' : ''}`;
      const costAria = cost === 0 ? 'gratuit' : `coût ${cost} coup${cost > 1 ? 's' : ''}`;
      return `
        <button type="button" class="case is-${item.rarity}" data-index="${index}"
          style="animation-delay:${index * 45}ms"
          aria-pressed="false"
          aria-label="Case ${index + 1} : ${rarity.name}, ${costAria}">
          <span class="case__rarity">${rarity.name}</span>
          <span class="case__gem" aria-hidden="true"></span>
          <span class="case__mark" aria-hidden="true">?</span>
          <span class="case__cost">${costLabel}</span>
        </button>`;
    })
    .join('');
}

function toggleCase(index) {
  if (state.selected.has(index)) {
    state.selected.delete(index);
    audio.sfx.click();
  } else if (state.selected.size >= 3) {
    audio.sfx.invalid();
    toast('Tu as déjà 3 cases. Touche-en une pour la retirer.');
    return;
  } else {
    state.selected.add(index);
    audio.sfx.click();
    if (state.selected.size === 3) audio.sfx.star();
  }
  updateRitual();
}

function updateRitual(level) {
  const selectedCases = [...state.selected].map((i) => state.cases[i]);
  const cost = ritualCost(selectedCases);
  const diff = level || DIFFICULTIES[state.difficulty];
  const moves = Math.max(1, diff.baseMoves - cost);

  $('ritual-count').textContent = `${state.selected.size} / 3`;
  $('ritual-cost').textContent = String(cost);
  $('ritual-cost-plural').textContent = cost > 1 ? 's' : '';
  $('ritual-moves').textContent = String(moves);

  // Afficher le nom de l'étape si c'est un niveau de la carte
  const title = document.querySelector('.screen--ritual .screen-title');
  if (level && level.name) {
    title.textContent = level.name;
  } else if (title) {
    title.textContent = 'Le Rituel';
  }

  for (const btn of document.querySelectorAll('.case')) {
    const index = Number(btn.dataset.index);
    const selected = state.selected.has(index);
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    btn.classList.toggle('is-dimmed', state.selected.size === 3 && !selected);
  }

  const confirm = $('btn-confirm-ritual');
  confirm.disabled = state.selected.size !== 3;
  if (state.selected.size === 3) {
    confirm.textContent = 'Ouvrir les cases';
  } else {
    const remaining = 3 - state.selected.size;
    confirm.textContent = `Choisis encore ${remaining} case${remaining > 1 ? 's' : ''}`;
  }
}

function updateRitualForLevel(level) {
  updateRitual(level);
}

// ------------------------------------------------------------
// Révélation
// ------------------------------------------------------------

function openReveal() {
  if (state.selected.size !== 3) return;
  state.selectedCases = [...state.selected].map((i) => state.cases[i]);
  state.revealIndex = 0;
  state.revealSeen = [];
  openOverlay('reveal-overlay');
  renderRevealStep();
}

function renderRevealStep() {
  clearTimeout(state.revealTimer);
  const item = state.selectedCases[state.revealIndex];
  if (!item) return;
  const rarity = RARITIES[item.rarity];
  const power = POWERS[item.power];

  const previous = state.revealSeen.find((r) => r.power === item.power);
  const tier = previous ? Math.max(previous.tier, rarity.tier) : rarity.tier;
  const uses = previous ? previous.uses + 1 : 1;

  if (previous) {
    previous.uses = uses;
    previous.tier = tier;
  } else {
    state.revealSeen.push({ power: item.power, tier, uses });
  }

  $('reveal-step').textContent = `${state.revealIndex + 1} / 3`;

  const caseEl = $('reveal-case');
  caseEl.className = `reveal-case is-${item.rarity}`;
  caseEl.innerHTML = '<span class="case__gem" aria-hidden="true"></span>';

  $('reveal-power-icon').innerHTML = powerIcon(item.power);
  $('reveal-power-tier').textContent =
    `${rarity.name} · Niveau ${ROMAN[tier - 1]}` + (uses > 1 ? ' · 2 charges' : '');
  $('reveal-power-name').textContent = power.name;
  $('reveal-power-desc').textContent =
    power.desc[tier - 1] + (uses > 1 ? ' Ce pouvoir sera utilisable deux fois.' : '');

  const card = document.querySelector('.reveal-card');
  card.classList.remove('is-revealed');

  const next = $('reveal-next');
  next.textContent = state.revealIndex < 2 ? 'Suivant' : 'Jouer';

  state.revealTimer = setTimeout(() => {
    caseEl.classList.add('is-open');
    card.classList.add('is-revealed');
    audio.sfx.reveal(tier);

    if (fx) {
      const rect = caseEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const color = rarity.color;
      fx.burst(cx, cy, {
        colors: [color, '#fff4e0', '#ffd166'],
        count: 22,
        speed: 190,
        size: 6,
        life: 0.9,
        gravity: 320,
        glow: true,
      });
      fx.ring(cx, cy, color, { maxRadius: 90, life: 0.6, width: 3 });
    }
  }, 230);
}

function nextReveal() {
  clearTimeout(state.revealTimer);
  audio.sfx.click();
  if (state.revealIndex < 2) {
    state.revealIndex += 1;
    renderRevealStep();
  } else {
    startGame();
  }
}

// ------------------------------------------------------------
// Partie
// ------------------------------------------------------------

function startGame() {
  clearTimeout(state.revealTimer);
  closeOverlay('reveal-overlay');

  const cases =
    state.selectedCases.length === 3
      ? state.selectedCases
      : [...state.selected].map((i) => state.cases[i]);
  const cost = ritualCost(cases);

  const level = state.currentLevelId ? getLevel(state.currentLevelId) : null;
  const difficulty = level
    ? {
        key: level.difficultyKey,
        name: level.name,
        icon: level.id <= 10 ? '🌱' : level.id <= 20 ? '🔥' : '💀',
        cols: level.cols,
        rows: level.rows,
        fruitCount: level.fruitCount,
        baseMoves: level.baseMoves,
        target: level.target,
      }
    : DIFFICULTIES[state.difficulty];

  state.game?.destroy();
  showScreen('game');
  $('mascot-game').innerHTML = mascotSVG('happy', 'hud');

  state.game = new Game({
    difficulty,
    cases,
    ritualCost: cost,
    levelId: level ? level.id : null,
    settings: state.data.settings,
    fx,
    onEnd: handleGameEnd,
    onToast: (message) => toast(message),
    onTargetReached: () => showTargetOverlay(),
  });

  toast('Bonne chance !');
}

// Enregistre une fin de partie : records, progression, récompenses.
// Retourne les infos nécessaires à l'écran de résultat.
function recordResult(result) {
  const level = result.levelId ? getLevel(result.levelId) : null;

  // Enregistrement du record par difficulté (compatibilité ancien mode)
  if (result.difficulty) {
    store.recordRun(state.data, result.difficulty, result.score, result.stars);
  }

  // Progression par étape
  let levelUnlocked = null;
  let nextLevel = null;
  let previousBest = 0;
  if (level) {
    previousBest = state.progression.bestByLevel[level.id]?.score || 0;
    recordLevelResult(state.progression, level.id, result.score, result.stars);
    const unlocked = unlockNext(state.progression, level.id);
    levelUnlocked = unlocked ? unlocked.unlocked : null;
    nextLevel = getLevel(level.id + 1);
  }

  // Récompenses accumulées (pièces + gemmes)
  const rewards = state.data ? store.addRewards(state.data, result.stars) : { coins: 0, gems: 0, totalCoins: 0, totalGems: 0 };

  if (level) {
    renderHome();
    renderMap();
  }

  return { levelUnlocked, nextLevel, rewards, previousBest };
}

function handleGameEnd(result) {
  const { levelUnlocked, nextLevel, rewards, previousBest } = recordResult(result);

  fillResult(result, {
    isNewBest: result.score > previousBest,
    bestScore: Math.max(previousBest, result.score),
    bestStars: 0,
    levelUnlocked,
    nextLevel,
    coinsEarned: rewards.coins,
    gemsEarned: rewards.gems,
    totalCoins: rewards.totalCoins,
    totalGems: rewards.totalGems,
  });
  openOverlay('result-overlay');
}

function showTargetOverlay() {
  // Pause le jeu pendant que l'overlay est affiché
  state.game?.pause();
  openOverlay('target-overlay');
  audio.sfx.target();
  const score = state.game?.score || 0;
  const target = state.game?.target || 1;
  const sub = score >= target * 2
    ? 'Doublé ! Chango te nomme roi de la jungle.'
    : score >= target * 1.5
    ? 'Largement dépassé. Beau jeu !'
    : 'Chango est impressionné. Continue !';
  $('target-sub').textContent = sub;

  // Grandes étoiles dorées (1 / 1.5x / 2x l'objectif)
  const stars = score >= target * 2 ? 3 : score >= target * 1.5 ? 2 : 1;
  const starsEl = $('target-stars');
  if (starsEl) {
    starsEl.innerHTML = [0, 1, 2]
      .map(
        (i) =>
          `<span class="star${i < stars ? ' is-on' : ''}" style="animation-delay:${i * 140}ms">★</span>`
      )
      .join('');
    starsEl.setAttribute('aria-label', `${stars} étoile${stars > 1 ? 's' : ''} sur 3`);
  }
}

function hideTargetOverlay(keepPlaying = false) {
  closeOverlay('target-overlay');
  const game = state.game;
  if (keepPlaying && game) {
    game.targetPopupHandled = true;
  }
  game?.resume();
  // Cas « objectif atteint sur le dernier coup » : re-vérifier la fin de partie
  if (keepPlaying && game && !game.over && game.moves <= 0) {
    game.afterMove();
  }
}

function fillResult(result, record) {
  const { score, stars, target, levelId } = result;
  const titles = ['Presque !', 'Objectif atteint !', 'Excellent !', 'Légendaire !'];
  const subs = [
    `Il te manquait ${formatNumber(Math.max(0, target - score))} points.`,
    'Chango est impressionné.',
    'Chango danse la banane.',
    'Chango te nomme roi de la jungle.',
  ];

  const level = levelId ? getLevel(levelId) : null;
  const nextLevel = record.nextLevel ? getLevel(record.nextLevel.id) : null;

  $('result-title').textContent = titles[stars];
  let sub = subs[stars];
  if (record.isNewBest && score > 0) sub = 'Nouveau record ! ' + sub;
  if (level && record.levelUnlocked) {
    sub = `Étape ${level.id} terminée ! L’étape ${record.levelUnlocked} est débloquée.`;
  }
  $('result-sub').textContent = sub;

  $('result-stars').innerHTML = [0, 1, 2]
    .map(
      (i) =>
        `<span class="star${i < stars ? ' is-on' : ''}" style="animation-delay:${i * 140}ms">★</span>`
    )
    .join('');
  $('result-stars').setAttribute('aria-label', `${stars} étoile${stars > 1 ? 's' : ''} sur 3`);

  $('result-score').textContent = formatNumber(score);
  $('result-best').textContent = formatNumber(record.bestScore);
  $('result-target').textContent = formatNumber(target);
  $('mascot-result').innerHTML = mascotSVG(stars > 0 ? 'happy' : 'sad', 'result');

  // Victoire = trophée doré · défaite = mascotte Chango
  const trophy = $('result-trophy');
  const mascotEl = $('mascot-result');
  if (trophy) trophy.hidden = stars === 0;
  if (mascotEl) mascotEl.hidden = stars > 0;

  // Récompenses
  $('result-coins-earned').textContent = record.coinsEarned || 0;
  $('result-gems-earned').textContent = record.gemsEarned || 0;
  $('result-coins-total').textContent = formatNumber(record.totalCoins || 0);

  // Boutons continuer / rejouer
  const continueBtn = document.getElementById('btn-result-continue');
  const replayBtn = document.getElementById('btn-replay');
  const canContinue = Boolean(nextLevel && stars > 0);

  if (continueBtn) {
    if (canContinue) {
      continueBtn.hidden = false;
      continueBtn.innerHTML = '<span class="btn-ico" aria-hidden="true"></span>Suivant';
      continueBtn.dataset.level = String(nextLevel.id);
      // Suivant = action principale quand on a gagné
      continueBtn.classList.add('btn--primary');
      continueBtn.classList.remove('btn--soft');
    } else {
      continueBtn.hidden = true;
    }
  }

  if (replayBtn) {
    if (canContinue) {
      // Rejouer = action secondaire (soft)
      replayBtn.classList.remove('btn--primary');
      replayBtn.classList.add('btn--soft');
      replayBtn.textContent = 'Rejouer ce niveau';
    } else {
      // Perdu ou dernière étape : rejouer = action principale
      replayBtn.classList.remove('btn--soft');
      replayBtn.classList.add('btn--primary');
      replayBtn.textContent = stars === 0 ? 'Rejouer le niveau' : 'Rejouer pour améliorer';
    }
  }

  const tips = [
    'Enchaîne les groupes en moins de 5 secondes pour faire monter le combo jusqu’à x3.',
    'Les cases épiques coûtent 2 coups, mais leurs pouvoirs peuvent renverser une partie.',
    'Garde ton x2 pour un très gros groupe : les points sont doublés.',
    'Chango s’incline. Il te reste un score encore plus haut à aller chercher.',
  ];
  let tip = tips[Math.min(stars, tips.length - 1)];
  if (result.reason === 'moves' && stars === 0) {
    tip = 'Tu as utilisé tous tes coups. Un +Coups bien placé peut offrir un second souffle.';
  }
  $('result-tip').textContent = tip;
}

function pauseGame() {
  if (!state.game || state.game.over) return;
  state.game.pause();
  openOverlay('pause-overlay');
}

function resumeGame() {
  closeOverlay('pause-overlay');
  state.game?.resume();
}

// ------------------------------------------------------------
// Réglages
// ------------------------------------------------------------

function resetResetButton() {
  const btn = $('setting-reset');
  if (!btn) return;
  state.resetArmed = false;
  clearTimeout(state.resetTimer);
  btn.textContent = 'Réinitialiser mes records';
  btn.classList.remove('is-armed');
}

function bindSettings() {
  $('setting-sound').addEventListener('change', (event) => {
    state.data.settings.sound = event.target.checked;
    applySettings();
    store.save(state.data);
    if (event.target.checked) audio.sfx.click();
  });

  $('setting-vibrations').addEventListener('change', (event) => {
    state.data.settings.vibrations = event.target.checked;
    applySettings();
    store.save(state.data);
    if (event.target.checked && navigator.vibrate) navigator.vibrate(20);
  });

  $('setting-motion').addEventListener('change', (event) => {
    state.data.settings.reduceMotion = event.target.checked;
    applySettings();
    store.save(state.data);
  });

  $('setting-reset').addEventListener('click', () => {
    if (!state.resetArmed) {
      state.resetArmed = true;
      const btn = $('setting-reset');
      btn.textContent = 'Appuie encore pour confirmer';
      btn.classList.add('is-armed');
      clearTimeout(state.resetTimer);
      state.resetTimer = setTimeout(resetResetButton, 3200);
      return;
    }
    store.resetBest(state.data);
    resetResetButton();
    renderHome();
    toast('Records réinitialisés.');
  });
}

// ------------------------------------------------------------
// Installation PWA
// ------------------------------------------------------------

function isIOS() {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function updateInstallUI() {
  const available = !isStandalone() && (Boolean(state.deferredPrompt) || isIOS());
  const pill = $('btn-install');
  const setting = $('setting-install');
  if (pill) pill.hidden = !available;
  if (setting) setting.hidden = !available;
}

function setupInstall() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    state.deferredPrompt = event;
    updateInstallUI();
  });

  window.addEventListener('appinstalled', () => {
    state.deferredPrompt = null;
    updateInstallUI();
    toast('Chango est installé !');
  });

  const install = async () => {
    if (state.deferredPrompt) {
      const prompt = state.deferredPrompt;
      state.deferredPrompt = null;
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice.outcome === 'accepted') {
          toast('Installation lancée !');
        } else {
          toast('Pas de souci, Chango reste dans le navigateur.');
        }
      } catch {
        toast('Installation indisponible. Utilise le menu du navigateur.');
      }
      updateInstallUI();
    } else {
      openOverlay('install-overlay');
    }
  };

  $('btn-install').addEventListener('click', install);
  $('setting-install').addEventListener('click', install);
  $('install-close').addEventListener('click', () => closeOverlay('install-overlay'));
  $('install-help-close').addEventListener('click', () => closeOverlay('install-overlay'));
  updateInstallUI();
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (location.protocol !== 'https:' && !local) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* le jeu fonctionne aussi sans cache */
    });
  });
}

// ------------------------------------------------------------
// Événements
// ------------------------------------------------------------

function bindEvents() {
  // Difficulté
  $('difficulty-list').addEventListener('click', (event) => {
    const card = event.target.closest('.difficulty-card');
    if (!card) return;
    state.difficulty = card.dataset.difficulty;
    updateDifficultyCards();
    audio.sfx.click();
  });

  $('btn-play').addEventListener('click', () => {
    showScreen('map');
    renderMap();
    audio.sfx.click();
  });
  $('btn-howto').addEventListener('click', () => openOverlay('howto-overlay'));
  $('howto-close').addEventListener('click', () => closeOverlay('howto-overlay'));
  $('howto-play').addEventListener('click', () => {
    closeOverlay('howto-overlay');
    goRitual();
  });

  $('btn-settings').addEventListener('click', () => openOverlay('settings-overlay'));
  $('settings-close').addEventListener('click', () => closeOverlay('settings-overlay'));

  // Rituel
  $('ritual-back').addEventListener('click', () => {
    // Revenir d'où l'on vient : carte si une étape est choisie, sinon accueil
    if (state.currentLevelId) {
      showScreen('map');
      renderMap();
    } else {
      goHome();
    }
  });
  $('cases').addEventListener('click', (event) => {
    const btn = event.target.closest('.case');
    if (!btn || btn.classList.contains('is-dimmed')) return;
    toggleCase(Number(btn.dataset.index));
  });
  $('btn-confirm-ritual').addEventListener('click', openReveal);

  // Révélation
  $('reveal-next').addEventListener('click', nextReveal);

  // Partie
  $('game-pause').addEventListener('click', pauseGame);
  $('btn-resume').addEventListener('click', resumeGame);
  $('btn-quit').addEventListener('click', () => {
    closeOverlay('pause-overlay');
    goHome();
  });

  // Carte
  $('map-back').addEventListener('click', goHome);
  $('map-settings').addEventListener('click', () => openOverlay('settings-overlay'));

  // Résultat
  $('btn-result-continue').addEventListener('click', () => {
    const btn = $('btn-result-continue');
    const levelId = Number(btn.dataset.level);
    closeOverlay('result-overlay');
    if (levelId && isUnlocked(state.progression, levelId)) {
      goLevel(levelId);
    } else {
      showScreen('map');
      renderMap();
    }
  });
  $('btn-replay').addEventListener('click', () => {
    closeOverlay('result-overlay');
    if (state.currentLevelId && isUnlocked(state.progression, state.currentLevelId)) {
      goLevel(state.currentLevelId);
    } else {
      goRitual();
    }
  });
  $('btn-result-home').addEventListener('click', goHome);

  // Objectif atteint — « Suivant » termine la partie comme une victoire
  $('btn-target-next').addEventListener('click', () => {
    const game = state.game;
    hideTargetOverlay();

    if (game && !game.over && state.currentLevelId) {
      // Considérer l'objectif atteint comme gagné : enregistrer tout de suite
      const result = {
        score: game.score,
        stars: Math.max(1, game.score >= game.target * 2 ? 3 : game.score >= game.target * 1.5 ? 2 : 1),
        target: game.target,
        difficulty: game.diff?.key,
        levelId: state.currentLevelId,
        reason: 'target',
      };
      game.over = true;
      game.destroy?.();
      recordResult(result);
    }

    const nextId = state.currentLevelId ? state.currentLevelId + 1 : null;
    if (nextId && isUnlocked(state.progression, nextId)) {
      goLevel(nextId);
    } else {
      showScreen('map');
      renderMap();
    }
  });
  $('btn-target-continue').addEventListener('click', () => hideTargetOverlay(true));

  // Réglages
  bindSettings();

  // Fermeture par le fond
  for (const id of ['settings-overlay', 'howto-overlay', 'install-overlay']) {
    const overlay = $(id);
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) closeOverlay(id);
    });
  }
  const pauseOverlay = $('pause-overlay');
  pauseOverlay.addEventListener('click', (event) => {
    if (event.target === pauseOverlay) resumeGame();
  });

  // Clavier
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (isOverlayOpen('settings-overlay')) {
      closeOverlay('settings-overlay');
    } else if (isOverlayOpen('howto-overlay')) {
      closeOverlay('howto-overlay');
    } else if (isOverlayOpen('install-overlay')) {
      closeOverlay('install-overlay');
    } else if (isOverlayOpen('pause-overlay')) {
      resumeGame();
    }
  });

  // Pause automatique quand l'app passe en arrière-plan
  document.addEventListener('visibilitychange', () => {
    if (
      document.hidden &&
      state.game &&
      !state.game.over &&
      !isOverlayOpen('pause-overlay') &&
      state.screen === 'game'
    ) {
      pauseGame();
    }
  });
}

// ------------------------------------------------------------

boot();

// Debug : accès à l'état depuis la console
window.__chango = state;
