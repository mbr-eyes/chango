// ============================================================
// Le plateau jouable : interactions, combos, pouvoirs, animations.
// ============================================================

import {
  COMBO_MULTIPLIERS,
  COMBO_WINDOW_MS,
  POWERS,
  RARITIES,
  ROMAN,
  starsForScore,
} from './config.js?v=16';
import { FRUITS, fruitSVG, fruitName } from './fruits.js?v=17';
import { powerIcon } from './powers.js?v=16';
import { mascotSVG } from './mascot.js?v=16';
import * as engine from './engine.js?v=16';
import * as audio from './audio.js?v=16';

const PLAY_FRUIT_ORDER = ['mango', 'banana', 'coconut', 'dragon', 'pineapple', 'papaya'];
const DEFAULT_HINT = 'Tape un groupe de 2 fruits ou plus.';

function formatNumber(value) {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function mergePowers(cases) {
  const map = new Map();
  for (const item of cases) {
    const tier = RARITIES[item.rarity].tier;
    const existing = map.get(item.power);
    if (existing) {
      existing.uses += 1;
      existing.tier = Math.max(existing.tier, tier);
    } else {
      map.set(item.power, { id: item.power, tier, uses: 1 });
    }
  }
  return [...map.values()];
}

export class Game {
  constructor({
    difficulty,
    cases,
    ritualCost = 0,
    levelId = null,
    settings,
    fx,
    onEnd,
    onToast,
    onTargetReached,
  }) {
    this.diff = difficulty;
    this.levelId = levelId;
    this.settings = settings;
    this.fx = fx;
    this.onEnd = onEnd;
    this.onToast = onToast;
    this.onTargetReached = onTargetReached;

    this.fruitKeys = PLAY_FRUIT_ORDER.slice(0, difficulty.fruitCount);
    let generated = engine.makeBoard(
      difficulty.rows,
      difficulty.cols,
      this.fruitKeys
    );
    let guard = 0;
    while (!engine.hasMoves(generated.board) && guard++ < 12) {
      generated = engine.makeBoard(difficulty.rows, difficulty.cols, this.fruitKeys);
    }
    this.board = generated.board;
    this.nextId = generated.nextId;

    this.score = 0;
    this.lastHudScore = 0;
    this.lastHudMoves = null;
    this.moves = Math.max(1, difficulty.baseMoves - ritualCost);
    this.target = difficulty.target;

    this.comboStep = 0;
    this.comboTimeout = null;
    this.x2Left = 0;
    this.targetCelebrated = false;
    this.targetPopupHandled = false;

    this.powers = mergePowers(cases);
    this.armed = -1;
    this.jokerSelection = [];
    this.jokerRequired = 0;
    this.jokerExecuting = false;

    this.busy = false;
    this.over = false;
    this.paused = false;
    this.destroyed = false;
    this.timers = new Set();
    this.hintTimeout = null;
    this.mascotTimeout = null;
    this.tiles = new Map();

    this.field = document.getElementById('board-field');
    this.frame = this.field.closest('.board-frame');
    this.belt = document.getElementById('power-belt');
    this.palette = document.getElementById('joker-palette');
    this.hintEl = document.getElementById('game-hint');
    this.scoreEl = document.getElementById('hud-score');
    this.movesEl = document.getElementById('hud-moves');
    this.targetLabelEl = document.getElementById('hud-target-label');
    this.fillEl = document.getElementById('target-fill');
    this.comboEl = document.getElementById('combo-badge');
    this.x2El = document.getElementById('x2-badge');
    this.targetCheckEl = document.getElementById('target-check');
    this.difficultyEl = document.getElementById('game-difficulty');
    this.mascotEl = document.getElementById('mascot-game');

    this.bindEvents();
    this.renderPowers();
    this.renderBoard();
    this.updateHUD();
    this.setHint(DEFAULT_HINT);
    this.scheduleHint();
    // Vérifier si l'objectif est déjà atteint au démarrage (plateau pré-rempli)
    this.later(() => this.checkTarget(), 100);
  }

  // ----------------------------------------------------------
  // Mise en place
  // ----------------------------------------------------------

  bindEvents() {
    this.onFieldClick = (event) => this.handleFieldClick(event);
    this.onBeltClick = (event) => this.handleBeltClick(event);
    this.onPaletteClick = (event) => this.handlePaletteClick(event);
    this.field.addEventListener('click', this.onFieldClick);
    this.belt.addEventListener('click', this.onBeltClick);
    this.palette.addEventListener('click', this.onPaletteClick);
  }

  renderBoard() {
    this.field.innerHTML = '';
    this.tiles.clear();
    this.field.style.setProperty('--cols', this.diff.cols);
    this.field.style.setProperty('--rows', this.diff.rows);

    const fragment = document.createDocumentFragment();
    for (let r = 0; r < this.diff.rows; r++) {
      for (let c = 0; c < this.diff.cols; c++) {
        const cell = this.board[r][c];
        if (!cell) continue;
        const el = this.createTileEl(cell, r, c, null);
        const inner = el.firstElementChild;
        if (inner) {
          inner.classList.add('is-new');
          inner.style.animationDelay = `${Math.min(320, (r + c) * 24)}ms`;
        }
        this.tiles.set(cell.id, el);
        fragment.append(el);
      }
    }
    this.field.append(fragment);
  }

  createTileEl(cell, row, col, spawnRow) {
    const el = document.createElement('div');
    el.className = 'tile';
    el.dataset.id = cell.id;
    el.dataset.fruit = cell.fruit;
    el.dataset.row = row;
    el.dataset.col = col;
    el.setAttribute('role', 'gridcell');
    el.setAttribute('aria-label', `${fruitName(cell.fruit)}, ligne ${row + 1}, colonne ${col + 1}`);
    el.innerHTML = `<div class="tile-inner tile--${cell.fruit}">${fruitSVG(cell.fruit)}</div>`;
    el.style.transform = this.tileTransform(spawnRow === null ? row : spawnRow, col);
    return el;
  }

  updateTile(el, cell, row, col) {
    el.dataset.row = row;
    el.dataset.col = col;
    if (el.dataset.fruit !== cell.fruit) {
      el.dataset.fruit = cell.fruit;
      el.innerHTML = `<div class="tile-inner tile--${cell.fruit}">${fruitSVG(cell.fruit)}</div>`;
      el.setAttribute('aria-label', `${fruitName(cell.fruit)}, ligne ${row + 1}, colonne ${col + 1}`);
    }
  }

  tileTransform(row, col) {
    return `translate(${col * 100}%, ${row * 100}%)`;
  }

  syncBoard() {
    const present = new Set();
    const spawns = [];

    for (let r = 0; r < this.diff.rows; r++) {
      for (let c = 0; c < this.diff.cols; c++) {
        const cell = this.board[r][c];
        if (!cell) continue;
        present.add(cell.id);
        let el = this.tiles.get(cell.id);
        if (!el) {
          const spawnRow = -1 - (spawns.length % 4);
          el = this.createTileEl(cell, r, c, spawnRow);
          this.field.append(el);
          this.tiles.set(cell.id, el);
          spawns.push({ el, r, c });
        } else {
          this.updateTile(el, cell, r, c);
          el.style.transform = this.tileTransform(r, c);
        }
      }
    }

    for (const [id, el] of [...this.tiles]) {
      if (!present.has(id)) {
        el.remove();
        this.tiles.delete(id);
      }
    }

    if (spawns.length) {
      requestAnimationFrame(() => {
        if (this.destroyed) return;
        for (const { el, r, c } of spawns) {
          el.style.transform = this.tileTransform(r, c);
          const inner = el.firstElementChild;
          if (inner) {
            inner.classList.add('is-new');
            this.later(() => inner.classList.remove('is-new'), 440);
          }
        }
      });
    }
  }

  renderPowers() {
    this.belt.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const power = this.powers[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'power-slot';

      if (!power) {
        btn.classList.add('is-empty');
        btn.disabled = true;
        btn.innerHTML = `
          <span class="power-slot__icon" aria-hidden="true">·</span>
          <span class="power-slot__name">—</span>
          <span class="power-slot__tier">vide</span>`;
      } else {
        const def = POWERS[power.id];
        btn.dataset.index = String(i);
        btn.classList.add(`power-slot--${power.id}`);
        if (power.uses <= 0) {
          btn.classList.add('is-used');
          btn.disabled = true;
        }
        if (this.armed === i) btn.classList.add('is-armed');
        btn.innerHTML = `
          <span class="power-slot__uses">${power.uses > 1 ? `×${power.uses}` : ''}</span>
          <span class="power-slot__icon" aria-hidden="true">${powerIcon(power.id)}</span>
          <span class="power-slot__name">${def.name}</span>
          <span class="power-slot__tier">Niv. ${ROMAN[power.tier - 1]}</span>`;
        btn.setAttribute(
          'aria-label',
          `${def.name}, niveau ${power.tier}, ${power.uses} utilisation${power.uses > 1 ? 's' : ''}. ${def.desc[power.tier - 1]}`
        );
      }

      this.belt.append(btn);
    }
  }

  // ----------------------------------------------------------
  // HUD
  // ----------------------------------------------------------

  updateHUD() {
    this.scoreEl.textContent = formatNumber(this.score);
    this.movesEl.textContent = String(this.moves);
    this.targetLabelEl.textContent = `/ ${formatNumber(this.target)}`;
    this.fillEl.style.width = `${Math.min(100, (this.score / this.target) * 100)}%`;
    this.targetCheckEl.hidden = this.score < this.target;
    this.difficultyEl.textContent = this.diff.name;

    if (this.score !== this.lastHudScore) {
      this.scoreEl.classList.remove('is-bumped');
      void this.scoreEl.offsetWidth;
      this.scoreEl.classList.add('is-bumped');
      this.lastHudScore = this.score;
    }

    if (this.lastHudMoves !== null && this.moves !== this.lastHudMoves) {
      this.movesEl.classList.remove('is-bumped');
      void this.movesEl.offsetWidth;
      this.movesEl.classList.add('is-bumped');
    }
    this.lastHudMoves = this.moves;
    this.movesEl.classList.toggle('is-low', this.moves <= 3 && this.moves > 0);
    this.movesEl.classList.toggle('is-zero', this.moves <= 0);

    if (this.comboStep > 0) {
      const label = `x${COMBO_MULTIPLIERS[this.comboStep]}`;
      if (this.comboEl.textContent !== label) {
        this.comboEl.textContent = label;
        this.comboEl.classList.remove('is-pop');
        void this.comboEl.offsetWidth;
        this.comboEl.classList.add('is-pop');
      }
      this.comboEl.hidden = false;
    } else {
      this.comboEl.hidden = true;
      this.comboEl.textContent = '';
    }

    if (this.x2Left > 0) {
      this.x2El.hidden = false;
      this.x2El.textContent = `x2 · ${this.x2Left}`;
    } else {
      this.x2El.hidden = true;
    }
  }

  setHint(text) {
    if (this.hintEl) this.hintEl.textContent = text;
  }

  toast(message) {
    this.onToast?.(message);
  }

  // ----------------------------------------------------------
  // Interactions plateau
  // ----------------------------------------------------------

  handleFieldClick(event) {
    if (this.busy || this.over || this.paused) return;
    const tileEl = event.target.closest('.tile');
    if (!tileEl) return;

    this.clearHintVisuals();
    const row = Number(tileEl.dataset.row);
    const col = Number(tileEl.dataset.col);

    if (this.armed >= 0) {
      const armedPower = this.powers[this.armed];
      if (armedPower?.id === 'bomb') {
        this.doBomb(row, col);
        return;
      }
      if (armedPower?.id === 'joker') {
        this.toast('Choisis une couleur dans la palette.');
        return;
      }
    }

    if (this.moves <= 0) {
      this.toast(this.hasMovesPower() ? 'Plus de coups : utilise +Coups !' : 'Plus de coups...');
      this.pulseMovesPower();
      return;
    }

    const group = engine.findGroup(this.board, row, col);
    if (group.length < 2) {
      audio.sfx.invalid();
      this.wiggleTile(tileEl);
      this.setHint('Il faut au moins 2 fruits identiques côte à côte.');
      return;
    }

    this.clearGroup(group);
  }

  clearGroup(group) {
    this.busy = true;
    this.clearHintVisuals();
    this.setHint('');

    const n = group.length;
    const multiplier = COMBO_MULTIPLIERS[this.comboStep];
    const base = engine.groupScore(n) * multiplier;
    const gained = this.applyScore(base);

    this.comboStep = Math.min(this.comboStep + 1, COMBO_MULTIPLIERS.length - 1);
    this.resetComboTimer();
    this.moves = Math.max(0, this.moves - 1);

    audio.sfx.pop(n, this.comboStep);
    if (this.comboStep >= 2) audio.sfx.combo(this.comboStep);
    this.vibrate(n >= 6 ? [15, 25, 20] : 12);

    this.spawnClearFx(group, n);
    this.showScorePopup(group, gained);
    this.markCleared(group);
    this.shake(n >= 9 ? 'lg' : n >= 5 ? 'md' : 'sm');
    if (n >= 8 || this.comboStep >= 3) this.react('wow');

    this.updateHUD();
    this.checkTarget();

    this.later(() => {
      engine.removeCells(this.board, group);
      this.collapseAndRefill();
    }, 290);

    this.later(() => {
      this.busy = false;
      this.afterMove();
    }, 540);
  }

  applyScore(base) {
    const doubled = this.x2Left > 0;
    const gained = Math.round(base * (doubled ? 2 : 1));
    this.score += gained;
    if (doubled) this.x2Left = Math.max(0, this.x2Left - 1);
    return gained;
  }

  collapseAndRefill() {
    engine.collapse(this.board);
    this.nextId = engine.refill(this.board, this.fruitKeys, Math.random, this.nextId);
    this.syncBoard();
  }

  afterMove() {
    if (this.destroyed || this.over) return;

    if (this.moves <= 0) {
      if (this.hasMovesPower()) {
        this.setHint('Dernier souffle : utilise +Coups pour continuer !');
        this.pulseMovesPower();
        this.toast('Plus de coups ! Utilise +Coups.');
        return;
      }
      // Si l'objectif est atteint mais que le popup n'a pas encore été
      // traité, laisser « Objectif atteint » gérer la suite.
      if (this.score >= this.target && !this.targetPopupHandled) {
        return;
      }
      this.finish('moves');
      return;
    }

    if (!engine.hasMoves(this.board)) {
      this.autoShuffle();
      return;
    }

    this.scheduleHint();
  }

  autoShuffle() {
    this.busy = true;
    this.setHint('Aucun groupe... Chango mélange le plateau.');
    this.toast('Chango mélange le plateau.');
    this.later(() => {
      if (this.destroyed || this.over) return;
      engine.shuffleBoard(this.board);
      engine.forceGroup(this.board, 4, this.fruitKeys);
      this.syncBoard();
      audio.sfx.shuffle();
      this.shake('sm');
      this.later(() => {
        this.busy = false;
        this.afterMove();
      }, 480);
    }, 240);
  }

  finish(reason) {
    if (this.over) return;
    this.over = true;
    this.busy = true;
    this.clearHintVisuals();
    clearTimeout(this.comboTimeout);
    clearTimeout(this.hintTimeout);
    this.disarm();

    const stars = starsForScore(this.score, this.target);
    this.updateHUD();

    if (stars > 0) {
      audio.sfx.win();
      audio.sfx.stars(stars);
      this.fx?.confetti(stars === 3 ? 120 : 70);
    } else {
      audio.sfx.lose();
    }

    if (this.mascotEl) {
      this.mascotEl.innerHTML = mascotSVG(stars > 0 ? 'happy' : 'sad', 'hud');
    }

    this.later(() => {
      this.onEnd?.({
        score: this.score,
        stars,
        target: this.target,
        difficulty: this.diff.key,
        levelId: this.levelId,
        reason,
      });
    }, 500);
  }

  // ----------------------------------------------------------
  // Pouvoirs
  // ----------------------------------------------------------

  handleBeltClick(event) {
    const btn = event.target.closest('.power-slot');
    if (!btn || btn.disabled) return;
    const index = Number(btn.dataset.index);
    if (Number.isInteger(index)) this.usePower(index);
  }

  usePower(index) {
    if (this.busy || this.over || this.paused) return;
    const power = this.powers[index];
    if (!power || power.uses <= 0) return;

    if (this.armed === index) {
      this.disarm();
      this.setHint(DEFAULT_HINT);
      audio.sfx.click();
      return;
    }

    if (this.armed >= 0) this.disarm();

    const def = POWERS[power.id];
    if (power.id !== 'moves' && this.moves <= 0) {
      this.toast('Plus de coups : utilise +Coups !');
      this.pulseMovesPower();
      return;
    }

    if (power.id === 'bomb' || power.id === 'joker') {
      this.arm(index);
      return;
    }

    if (power.id === 'moves') {
      this.activateMoves(index);
      return;
    }

    if (power.id === 'shuffle') {
      this.doShuffle(index);
      return;
    }

    if (power.id === 'x2') {
      this.doX2(index);
    }
  }

  arm(index) {
    const power = this.powers[index];
    if (!power) return;
    this.disarm();
    this.armed = index;
    this.clearHintVisuals();
    this.renderPowers();
    audio.sfx.click();

    if (power.id === 'bomb') {
      this.field.classList.add('is-targeting');
      this.setHint('Tape une zone du plateau pour larguer la bombe.');
    } else if (power.id === 'joker') {
      this.showPalette();
      this.setHint('Choisis une couleur à effacer.');
    }
  }

  disarm() {
    const had = this.armed >= 0 || !this.palette.hidden;
    this.armed = -1;
    this.jokerSelection = [];
    this.jokerRequired = 0;
    this.field.classList.remove('is-targeting');
    this.palette.hidden = true;
    this.palette.innerHTML = '';
    if (had) this.renderPowers();
  }

  consumePower(index) {
    const power = this.powers[index];
    if (!power) return;
    power.uses = Math.max(0, power.uses - 1);
    if (power.uses <= 0 && this.armed === index) this.armed = -1;
    this.renderPowers();
  }

  hasMovesPower() {
    return this.powers.some((p) => p.id === 'moves' && p.uses > 0);
  }

  pulseMovesPower() {
    const slot = this.belt.querySelector('.power-slot--moves');
    if (!slot) return;
    slot.classList.remove('is-urgent');
    void slot.offsetWidth;
    slot.classList.add('is-urgent');
    this.later(() => slot.classList.remove('is-urgent'), 1800);
  }

  activateMoves(index) {
    const power = this.powers[index];
    if (!power) return;
    const amount = POWERS.moves.add[power.tier - 1];
    this.moves += amount;
    this.consumePower(index);
    audio.sfx.moves();
    this.vibrate([12, 25, 12]);
    this.spawnHudBurst(this.movesEl, '#5eead4');
    this.updateHUD();
    this.toast(`+${amount} coups !`);
    this.setHint(`+${amount} coups. Il te reste ${this.moves} coups.`);
    this.scheduleHint();
  }

  showPalette() {
    const present = PLAY_FRUIT_ORDER.filter(
      (fruit) => this.fruitKeys.includes(fruit) && engine.countFruit(this.board, fruit) > 0
    );
    this.jokerSelection = [];
    const tier = this.powers[this.armed]?.tier || 1;
    this.jokerRequired = Math.min(POWERS.joker.colors[tier - 1], present.length);
    this.palette.hidden = false;
    this.palette.innerHTML =
      present
        .map(
          (fruit) => `
          <button type="button" class="joker-color tile--${fruit}" data-fruit="${fruit}" aria-label="${fruitName(fruit)}">
            ${fruitSVG(fruit)}
          </button>`
        )
        .join('') +
      `<button type="button" class="joker-cancel" data-cancel="1" aria-label="Annuler">✕</button>`;
  }

  handlePaletteClick(event) {
    if (this.busy) return;
    const cancel = event.target.closest('[data-cancel]');
    if (cancel) {
      this.disarm();
      this.setHint(DEFAULT_HINT);
      audio.sfx.click();
      return;
    }
    const btn = event.target.closest('[data-fruit]');
    if (!btn) return;
    this.toggleJokerColor(btn.dataset.fruit);
  }

  toggleJokerColor(fruit) {
    if (this.armed < 0 || this.powers[this.armed]?.id !== 'joker') return;
    if (this.jokerExecuting) return;

    const index = this.jokerSelection.indexOf(fruit);
    if (index >= 0) {
      this.jokerSelection.splice(index, 1);
    } else if (this.jokerSelection.length < this.jokerRequired) {
      this.jokerSelection.push(fruit);
    }

    for (const btn of this.palette.querySelectorAll('[data-fruit]')) {
      btn.classList.toggle('is-selected', this.jokerSelection.includes(btn.dataset.fruit));
    }

    if (this.jokerSelection.length >= this.jokerRequired) {
      this.jokerExecuting = true;
      this.busy = true;
      this.setHint('Joker !');
      this.later(() => this.executeJoker(), 180);
    } else {
      this.setHint(`Encore ${this.jokerRequired - this.jokerSelection.length} couleur à choisir.`);
      audio.sfx.click();
    }
  }

  executeJoker() {
    if (this.destroyed || this.over) return;
    const index = this.armed;
    const power = this.powers[index];
    if (!power || power.id !== 'joker') {
      this.jokerExecuting = false;
      this.busy = false;
      return;
    }

    const cells = engine.cellsOfFruits(this.board, this.jokerSelection);
    if (!cells.length) {
      this.jokerExecuting = false;
      this.busy = false;
      this.disarm();
      return;
    }

    this.clearHintVisuals();
    this.moves = Math.max(0, this.moves - 1);
    const base = cells.length * POWERS.joker.perTile[power.tier - 1];
    const gained = this.applyScore(base);
    this.consumePower(index);
    this.disarm();
    this.jokerExecuting = false;

    audio.sfx.joker();
    this.vibrate([15, 30, 20]);
    this.spawnClearFx(cells, cells.length);
    this.showScorePopup(cells, gained);
    this.markCleared(cells);
    this.shake(cells.length >= 12 ? 'lg' : 'md');
    this.updateHUD();
    this.checkTarget();

    this.later(() => {
      engine.removeCells(this.board, cells);
      this.collapseAndRefill();
    }, 300);

    this.later(() => {
      this.busy = false;
      this.afterMove();
    }, 580);
  }

  doBomb(row, col) {
    const index = this.armed;
    const power = this.powers[index];
    if (!power || power.id !== 'bomb') return;

    const size = POWERS.bomb.area[power.tier - 1];
    const cells = engine.cellsInArea(this.board, row, col, size);
    if (!cells.length) return;

    this.busy = true;
    this.clearHintVisuals();
    this.moves = Math.max(0, this.moves - 1);
    const base = POWERS.bomb.flat[power.tier - 1] + cells.length * 10;
    const gained = this.applyScore(base);
    this.consumePower(index);
    this.disarm();

    audio.sfx.bomb();
    this.vibrate([25, 40, 45]);
    this.spawnClearFx(cells, cells.length);
    this.showScorePopup(cells, gained);
    this.markCleared(cells);
    this.shake('lg');
    this.setHint('Boom !');
    this.updateHUD();
    this.checkTarget();

    this.later(() => {
      engine.removeCells(this.board, cells);
      this.collapseAndRefill();
    }, 320);

    this.later(() => {
      this.busy = false;
      this.afterMove();
    }, 600);
  }

  doShuffle(index) {
    const power = this.powers[index];
    if (!power || power.id !== 'shuffle') return;

    this.busy = true;
    this.clearHintVisuals();
    this.moves = Math.max(0, this.moves - 1);
    this.consumePower(index);
    const gained = this.applyScore(POWERS.shuffle.flat[power.tier - 1]);
    this.disarm();

    audio.sfx.shuffle();
    this.shake('sm');
    this.setHint('Chango mélange le plateau...');
    this.toast(gained > 0 ? `Mélange ! +${formatNumber(gained)}` : 'Mélange !');

    this.later(() => {
      if (this.destroyed || this.over) return;
      engine.shuffleBoard(this.board);
      engine.forceGroup(this.board, POWERS.shuffle.group[power.tier - 1], this.fruitKeys);
      this.syncBoard();
      this.updateHUD();
      this.checkTarget();
      this.later(() => {
        const group = engine.findLargestGroup(this.board);
        for (const { cell } of group) this.tiles.get(cell.id)?.classList.add('is-hint');
        this.setHint('Un gros groupe t’attend. À toi de jouer !');
        this.later(() => this.clearHintVisuals(), 2200);
        this.busy = false;
        this.afterMove();
      }, 420);
    }, 180);
  }

  doX2(index) {
    const power = this.powers[index];
    if (!power || power.id !== 'x2') return;
    const amount = POWERS.x2.clears[power.tier - 1];
    this.x2Left += amount;
    this.consumePower(index);
    audio.sfx.x2();
    this.vibrate([10, 20, 10]);
    this.spawnHudBurst(this.x2El, '#fde68a');
    this.updateHUD();
    this.toast(`Points doublés sur ${this.x2Left} coups !`);
    this.setHint('Chaque coup rapporte double. Fonce !');
    this.scheduleHint();
  }

  // ----------------------------------------------------------
  // Combo
  // ----------------------------------------------------------

  resetComboTimer() {
    clearTimeout(this.comboTimeout);
    if (this.comboStep <= 0) return;
    this.comboTimeout = setTimeout(() => {
      if (this.over || this.paused || this.destroyed) return;
      this.comboStep = 0;
      this.updateHUD();
      this.setHint('Combo perdu... enchaîne les groupes plus vite !');
    }, COMBO_WINDOW_MS);
  }

  // ----------------------------------------------------------
  // Indices
  // ----------------------------------------------------------

  scheduleHint() {
    clearTimeout(this.hintTimeout);
    this.hintTimeout = setTimeout(() => {
      if (this.busy || this.over || this.paused || this.armed >= 0) return;
      const group = engine.findLargestGroup(this.board);
      if (group.length < 2) return;
      for (const { cell } of group) this.tiles.get(cell.id)?.classList.add('is-hint');
      this.setHint('Un petit coup de pouce : ce groupe rapporte gros.');
    }, 8000);
  }

  clearHintVisuals() {
    for (const el of this.tiles.values()) el.classList.remove('is-hint');
  }

  // ----------------------------------------------------------
  // Effets
  // ----------------------------------------------------------

  spawnClearFx(cells, n) {
    if (!this.fx) return;
    const step = Math.max(1, Math.ceil(cells.length / 10));
    const rects = [];
    for (let i = 0; i < cells.length; i += step) {
      const { cell } = cells[i];
      const el = this.tiles.get(cell.id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      rects.push({ x, y });
      const color = FRUITS[cell.fruit]?.color || '#ffd166';
      this.fx.burst(x, y, {
        colors: [color, '#fff4e0', '#ffd166'],
        count: 5,
        speed: 130 + Math.min(n, 10) * 12,
        size: 5,
        life: 0.65,
        gravity: 460,
        glow: true,
      });
    }

    if (rects.length) {
      const cx = rects.reduce((s, r) => s + r.x, 0) / rects.length;
      const cy = rects.reduce((s, r) => s + r.y, 0) / rects.length;
      this.fx.ring(cx, cy, '#ffd166', {
        maxRadius: 46 + Math.min(n, 10) * 5,
        life: 0.5,
        width: 3,
      });
      if (n >= 7) {
        this.fx.burst(cx, cy, {
          colors: ['#ffd166', '#ff9f1c', '#fff4e0'],
          count: 18,
          speed: 220,
          size: 6,
          life: 0.85,
          gravity: 420,
          glow: true,
        });
      }
    }
  }

  showScorePopup(cells, amount) {
    if (!this.frame) return;
    const rects = [];
    for (const { cell } of cells) {
      const el = this.tiles.get(cell.id);
      if (el) rects.push(el.getBoundingClientRect());
    }
    if (!rects.length) return;

    const frameRect = this.frame.getBoundingClientRect();
    const x =
      rects.reduce((s, r) => s + r.left + r.width / 2, 0) / rects.length - frameRect.left;
    const y =
      rects.reduce((s, r) => s + r.top + r.height / 2, 0) / rects.length - frameRect.top;

    const el = document.createElement('div');
    el.className = `score-pop${amount >= 500 ? ' score-pop--big' : ''}`;
    el.textContent = `+${formatNumber(amount)}`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    this.frame.append(el);
    this.later(() => el.remove(), 1000);
  }

  spawnHudBurst(el, color) {
    if (!this.fx || !el) return;
    const rect = el.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    this.fx.burst(x, y, {
      colors: [color, '#fff4e0'],
      count: 14,
      speed: 150,
      size: 5,
      life: 0.7,
      gravity: 240,
      glow: true,
    });
    this.fx.ring(x, y, color, { maxRadius: 48, life: 0.45, width: 2.5 });
  }

  markCleared(cells) {
    for (const { cell } of cells) {
      const el = this.tiles.get(cell.id);
      if (!el) continue;
      el.classList.remove('is-hint');
      el.classList.add('is-cleared');
    }
  }

  wiggleTile(el) {
    const inner = el.firstElementChild;
    if (!inner) return;
    inner.classList.remove('is-wiggle');
    void inner.offsetWidth;
    inner.classList.add('is-wiggle');
    this.later(() => inner.classList.remove('is-wiggle'), 360);
  }

  shake(size) {
    if (this.settings.reduceMotion || !this.frame) return;
    const cls = `is-shaking-${size}`;
    this.frame.classList.remove('is-shaking-sm', 'is-shaking-md', 'is-shaking-lg');
    void this.frame.offsetWidth;
    this.frame.classList.add(cls);
    this.later(() => this.frame.classList.remove(cls), 620);
  }

  vibrate(pattern) {
    if (!this.settings.vibrations) return;
    if (typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        /* ignore */
      }
    }
  }

  react(mood, duration = 1200) {
    if (!this.mascotEl) return;
    this.mascotEl.innerHTML = mascotSVG(mood, 'hud');
    clearTimeout(this.mascotTimeout);
    this.mascotTimeout = setTimeout(() => {
      if (!this.over && !this.destroyed) {
        this.mascotEl.innerHTML = mascotSVG('happy', 'hud');
      }
    }, duration);
  }

  checkTarget() {
    if (this.targetCelebrated || this.score < this.target) return;
    this.targetCelebrated = true;
    audio.sfx.target();
    this.fx?.confetti(36);
    this.toast('Objectif atteint !');
    this.setHint('Objectif atteint ! Vise les 2× pour la troisième étoile.');
    this.react('wow', 1500);
    // Notifier que l'objectif est atteint (popup affichée par l'appelant)
    this.onTargetReached?.();
  }

  // ----------------------------------------------------------
  // Pause / nettoyage
  // ----------------------------------------------------------

  pause() {
    if (this.over) return;
    this.paused = true;
    clearTimeout(this.comboTimeout);
    clearTimeout(this.hintTimeout);
    this.clearHintVisuals();
  }

  resume() {
    if (this.over) return;
    this.paused = false;
    if (this.comboStep > 0) this.resetComboTimer();
    this.scheduleHint();
  }

  later(fn, ms) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      if (!this.destroyed) fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  destroy() {
    this.destroyed = true;
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
    clearTimeout(this.comboTimeout);
    clearTimeout(this.hintTimeout);
    clearTimeout(this.mascotTimeout);
    this.field.removeEventListener('click', this.onFieldClick);
    this.belt.removeEventListener('click', this.onBeltClick);
    this.palette.removeEventListener('click', this.onPaletteClick);
    this.field.innerHTML = '';
    this.belt.innerHTML = '';
    this.palette.innerHTML = '';
    this.palette.hidden = true;
    this.field.classList.remove('is-targeting');
    this.frame?.classList.remove('is-shaking-sm', 'is-shaking-md', 'is-shaking-lg');
    this.tiles.clear();
  }
}
