// Logique pure du plateau, sans DOM : groupes, gravité, recharge, mélange.

export function makeBoard(rows, cols, fruits, rng = Math.random, startId = 1) {
  let id = startId;
  const board = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      row.push({
        id: id++,
        fruit: fruits[Math.floor(rng() * fruits.length)],
      });
    }
    board.push(row);
  }
  return { board, nextId: id };
}

export function cloneBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function findGroup(board, row, col) {
  const start = board[row]?.[col];
  if (!start) return [];
  const rows = board.length;
  const cols = board[0].length;
  const fruit = start.fruit;
  const seen = new Uint8Array(rows * cols);
  const stack = [[row, col]];
  const cells = [];
  seen[row * cols + col] = 1;

  while (stack.length) {
    const [r, c] = stack.pop();
    cells.push({ r, c, cell: board[r][c] });
    if (r > 0 && !seen[(r - 1) * cols + c] && board[r - 1][c]?.fruit === fruit) {
      seen[(r - 1) * cols + c] = 1;
      stack.push([r - 1, c]);
    }
    if (r < rows - 1 && !seen[(r + 1) * cols + c] && board[r + 1][c]?.fruit === fruit) {
      seen[(r + 1) * cols + c] = 1;
      stack.push([r + 1, c]);
    }
    if (c > 0 && !seen[r * cols + c - 1] && board[r][c - 1]?.fruit === fruit) {
      seen[r * cols + c - 1] = 1;
      stack.push([r, c - 1]);
    }
    if (c < cols - 1 && !seen[r * cols + c + 1] && board[r][c + 1]?.fruit === fruit) {
      seen[r * cols + c + 1] = 1;
      stack.push([r, c + 1]);
    }
  }

  return cells;
}

export function listGroups(board, minSize = 2) {
  const rows = board.length;
  const cols = board[0].length;
  const seen = new Uint8Array(rows * cols);
  const groups = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (seen[r * cols + c] || !board[r][c]) continue;
      const group = findGroup(board, r, c);
      for (const { r: rr, c: cc } of group) seen[rr * cols + cc] = 1;
      if (group.length >= minSize) groups.push(group);
    }
  }

  return groups;
}

export function findLargestGroup(board, minSize = 2) {
  let best = [];
  for (const group of listGroups(board, minSize)) {
    if (group.length > best.length) best = group;
  }
  return best;
}

export function hasMoves(board) {
  const rows = board.length;
  const cols = board[0].length;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const fruit = board[r][c]?.fruit;
      if (!fruit) continue;
      if (c < cols - 1 && board[r][c + 1]?.fruit === fruit) return true;
      if (r < rows - 1 && board[r + 1][c]?.fruit === fruit) return true;
    }
  }
  return false;
}

export function collapse(board) {
  const rows = board.length;
  const cols = board[0].length;
  let changed = false;
  for (let c = 0; c < cols; c++) {
    let write = rows - 1;
    for (let r = rows - 1; r >= 0; r--) {
      const cell = board[r][c];
      if (!cell) continue;
      if (write !== r) {
        board[write][c] = cell;
        board[r][c] = null;
        changed = true;
      }
      write--;
    }
  }
  return changed;
}

export function refill(board, fruits, rng = Math.random, nextId = 1) {
  const rows = board.length;
  const cols = board[0].length;
  let id = nextId;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      if (board[r][c]) continue;
      board[r][c] = {
        id: id++,
        fruit: fruits[Math.floor(rng() * fruits.length)],
      };
    }
  }
  return id;
}

export function removeCells(board, cells) {
  for (const { r, c } of cells) board[r][c] = null;
}

export function cellsInArea(board, row, col, size) {
  const rows = board.length;
  const cols = board[0].length;
  const half = Math.floor(size / 2);
  const r0 = Math.max(0, row - half);
  const r1 = Math.min(rows - 1, row + (size - 1 - half));
  const c0 = Math.max(0, col - half);
  const c1 = Math.min(cols - 1, col + (size - 1 - half));
  const cells = [];
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (board[r][c]) cells.push({ r, c, cell: board[r][c] });
    }
  }
  return cells;
}

export function fruitsPresent(board) {
  const set = new Set();
  for (const row of board) {
    for (const cell of row) {
      if (cell) set.add(cell.fruit);
    }
  }
  return [...set];
}

export function countFruit(board, fruit) {
  let count = 0;
  for (const row of board) {
    for (const cell of row) {
      if (cell?.fruit === fruit) count++;
    }
  }
  return count;
}

export function cellsOfFruits(board, fruits) {
  const wanted = new Set(fruits);
  const cells = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] && wanted.has(board[r][c].fruit)) {
        cells.push({ r, c, cell: board[r][c] });
      }
    }
  }
  return cells;
}

export function shuffleBoard(board, rng = Math.random) {
  const rows = board.length;
  const cols = board[0].length;
  const cells = [];
  for (const row of board) {
    for (const cell of row) {
      if (cell) cells.push(cell);
    }
  }
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  let i = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c]) board[r][c] = cells[i++];
    }
  }
  return board;
}

export function forceGroup(board, size, fruits, rng = Math.random) {
  const rows = board.length;
  const cols = board[0].length;
  const target = Math.max(2, Math.min(size, rows * cols));
  const fruit = fruits[Math.floor(rng() * fruits.length)];
  const startR = Math.floor(rng() * rows);
  const startC = Math.floor(rng() * cols);
  const chosen = [{ r: startR, c: startC }];
  const used = new Set([startR * cols + startC]);

  while (chosen.length < target) {
    const base = chosen[Math.floor(rng() * chosen.length)];
    const neighbors = [];
    if (base.r > 0) neighbors.push({ r: base.r - 1, c: base.c });
    if (base.r < rows - 1) neighbors.push({ r: base.r + 1, c: base.c });
    if (base.c > 0) neighbors.push({ r: base.r, c: base.c - 1 });
    if (base.c < cols - 1) neighbors.push({ r: base.r, c: base.c + 1 });
    const free = neighbors.filter((n) => !used.has(n.r * cols + n.c));
    if (!free.length) break;
    const next = free[Math.floor(rng() * free.length)];
    used.add(next.r * cols + next.c);
    chosen.push(next);
  }

  for (const { r, c } of chosen) {
    if (board[r][c]) board[r][c].fruit = fruit;
  }
  return chosen;
}

export function groupScore(n) {
  return n * n * 10;
}

// Générateur pseudo-aléatoire déterministe, utile pour les simulations.
export function createRng(seed = 1) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
